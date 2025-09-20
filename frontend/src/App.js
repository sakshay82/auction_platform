import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { LoadingProvider } from './contexts/LoadingContext';
import { setGlobalErrorHandler, setGlobalAuthHandler, checkBackendHealth } from './services/api';
import Layout from './components/common/Layout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ItemsPage from './pages/ItemsPage';
import ItemDetailPage from './pages/ItemDetailPage';
import CreateItemPage from './pages/CreateItemPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import ToastContainer from './components/common/Toast';
import { GlobalLoadingOverlay } from './components/common/LoadingSpinner';

// Backend connectivity component
function BackendConnectivityCheck({ children }) {
  const [backendStatus, setBackendStatus] = useState('checking');
  const { showError, showSuccess, showWarning } = useToast();

  useEffect(() => {
    const checkConnectivity = async () => {
      const result = await checkBackendHealth();
      if (result.success) {
        setBackendStatus('connected');
        console.log('Backend connected:', result.service);
      } else {
        setBackendStatus('disconnected');
        showError('Unable to connect to backend server. Please ensure the server is running.', 10000);
      }
    };

    checkConnectivity();

    // Check connectivity every 30 seconds if disconnected
    const interval = setInterval(() => {
      if (backendStatus === 'disconnected') {
        checkConnectivity();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [backendStatus, showError]);

  if (backendStatus === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Connecting to server...</p>
        </div>
      </div>
    );
  }

  return children;
}

// Inner App component that has access to contexts
function AppContent() {
  const { showError, showWarning, showSuccess, showInfo } = useToast();

  // Component to handle auth integration
  function AuthIntegratedApp() {
    const { handleAuthError } = useAuth();

    useEffect(() => {
      // Set up global error handlers
      setGlobalErrorHandler((error) => {
        // Handle global errors like network issues
        if (error.type === 'NETWORK') {
          showError('Connection lost. Please check your internet connection.', 8000);
        } else if (error.type === 'SERVER') {
          showError('Server is temporarily unavailable. Please try again later.', 8000);
        }
      });

      setGlobalAuthHandler((parsedError) => {
        // Handle authentication errors globally through auth context
        handleAuthError(parsedError);
      });
    }, [showError, showWarning, handleAuthError]);

    return (
      <Router>
        <div className="App">
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/items" element={<ItemsPage />} />
              <Route path="/items/:id" element={<ItemDetailPage />} />
              <Route 
                path="/create-item" 
                element={
                  <ProtectedRoute>
                    <CreateItemPage />
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </Layout>
          <ToastContainer />
          <GlobalLoadingOverlay />
        </div>
      </Router>
    );
  }

  return (
    <BackendConnectivityCheck>
      <AuthProvider showToast={{ showError, showWarning, showSuccess, showInfo }}>
        <AuthIntegratedApp />
      </AuthProvider>
    </BackendConnectivityCheck>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <LoadingProvider>
          <AppContent />
        </LoadingProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
