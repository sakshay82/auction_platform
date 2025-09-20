import api from './api';

/**
 * Authentication service functions for API calls
 */

/**
 * Register a new user
 * @param {string} name - User's full name
 * @param {string} email - User's email address
 * @param {string} password - User's password
 * @returns {Promise<Object>} Response with user data or error
 */
export const registerUser = async (name, email, password) => {
  try {
    const response = await api.post('/users/register', {
      name,
      email,
      password,
    });
    
    // Store JWT token in localStorage
    if (response.data.token) {
      localStorage.setItem('authToken', response.data.token);
    }
    
    return {
      success: true,
      data: response.data,
      user: response.data.user || response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Registration failed',
      status: error.response?.status
    };
  }
};

/**
 * Login user with credentials
 * @param {string} email - User's email address
 * @param {string} password - User's password
 * @returns {Promise<Object>} Response with user data or error
 */
export const loginUser = async (email, password) => {
  try {
    const response = await api.post('/users/login', {
      email,
      password,
    });
    
    // Store JWT token in localStorage
    if (response.data.token) {
      localStorage.setItem('authToken', response.data.token);
    }
    
    return {
      success: true,
      data: response.data,
      user: response.data.user || response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Login failed',
      status: error.response?.status
    };
  }
};

/**
 * Logout current user
 * @returns {Promise<Object>} Response indicating success or failure
 */
export const logoutUser = async () => {
  try {
    // Clear JWT token from localStorage
    localStorage.removeItem('authToken');
    
    // Note: We don't need to call server logout since JWT is stateless
    return {
      success: true
    };
  } catch (error) {
    // Even if logout fails, we should clear client state
    localStorage.removeItem('authToken');
    return {
      success: true,
      error: error.response?.data?.message || 'Logout completed'
    };
  }
};

/**
 * Check if user has a valid token
 * @returns {boolean} True if token exists
 */
export const hasValidToken = () => {
  const token = localStorage.getItem('authToken');
  return !!token;
};

/**
 * Get current user information
 * @returns {Promise<Object>} Response with user data or error
 */
export const getCurrentUser = async () => {
  try {
    const response = await api.get('/users/me');
    return {
      success: true,
      data: response.data,
      user: response.data
    };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to get user info',
      status: error.response?.status
    };
  }
};

/**
 * Verify if user is authenticated
 * @returns {Promise<boolean>} True if authenticated, false otherwise
 */
export const verifyAuthentication = async () => {
  try {
    const result = await getCurrentUser();
    return result.success;
  } catch (error) {
    return false;
  }
};