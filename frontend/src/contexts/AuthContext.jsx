import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { registerUser, loginUser, logoutUser, getCurrentUser } from '../services/authService';
import { handleApiError } from '../utils/errorHandler';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children, showToast }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tokenCheckInterval, setTokenCheckInterval] = useState(null);

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Set up periodic token validation when user is authenticated
  useEffect(() => {
    if (user && !tokenCheckInterval) {
      // Check token validity every 5 minutes
      const interval = setInterval(() => {
        validateToken();
      }, 5 * 60 * 1000);
      setTokenCheckInterval(interval);
    } else if (!user && tokenCheckInterval) {
      clearInterval(tokenCheckInterval);
      setTokenCheckInterval(null);
    }

    return () => {
      if (tokenCheckInterval) {
        clearInterval(tokenCheckInterval);
      }
    };
  }, [user, tokenCheckInterval]);

  const checkAuthStatus = async () => {
    try {
      setLoading(true);
      
      // Check if we have a token first
      const token = localStorage.getItem('authToken');
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      
      // If we have a token, verify it with the server
      const result = await getCurrentUser();
      if (result.success) {
        setUser(result.user);
      } else {
        // Token is invalid, clear it
        localStorage.removeItem('authToken');
        setUser(null);
      }
    } catch (error) {
      // Token is invalid or server error, clear it
      localStorage.removeItem('authToken');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Validate token periodically to handle expiry
  const validateToken = useCallback(async () => {
    try {
      const result = await getCurrentUser();
      if (!result.success) {
        // Token is invalid or expired
        handleTokenExpiry();
      }
    } catch (error) {
      // Token validation failed
      handleTokenExpiry();
    }
  }, []);

  // Handle token expiry by logging out user
  const handleTokenExpiry = useCallback(() => {
    setUser(null);
    setError(null);
    if (tokenCheckInterval) {
      clearInterval(tokenCheckInterval);
      setTokenCheckInterval(null);
    }
    if (showToast?.showWarning) {
      showToast.showWarning('Your session has expired. Please log in again.');
    }
  }, [tokenCheckInterval, showToast]);

  const login = async (email, password) => {
    try {
      setError(null);
      setLoading(true);
      
      const result = await loginUser(email, password);
      
      if (result.success) {
        setUser(result.user);
        if (showToast?.showSuccess) {
          showToast.showSuccess('Successfully logged in!');
        }
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      const parsedError = handleApiError(error, showToast?.showError, 'Login failed. Please check your credentials.');
      setError(parsedError.message);
      return { success: false, error: parsedError.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    try {
      setError(null);
      setLoading(true);
      
      const result = await registerUser(name, email, password);
      
      if (result.success) {
        setUser(result.user);
        if (showToast?.showSuccess) {
          showToast.showSuccess('Account created successfully!');
        }
        return { success: true };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      const parsedError = handleApiError(error, showToast?.showError, 'Registration failed. Please try again.');
      setError(parsedError.message);
      return { success: false, error: parsedError.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      if (showToast?.showInfo) {
        showToast.showInfo('Successfully logged out');
      }
    } catch (error) {
      handleApiError(error, showToast?.showError, 'Logout failed');
    } finally {
      setUser(null);
      setError(null);
    }
  };

  const clearError = () => {
    setError(null);
  };

  // Handle global authentication errors
  const handleAuthError = useCallback((parsedError) => {
    handleTokenExpiry();
    setError(parsedError.message);
  }, [handleTokenExpiry]);

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    clearError,
    handleAuthError,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};