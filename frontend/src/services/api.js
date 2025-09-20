import axios from 'axios';
import { parseApiError, ERROR_TYPES } from '../utils/errorHandler';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8080/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false, // Temporarily disable for testing
});

// Global error handlers that can be set by the app
let globalErrorHandler = null;
let globalAuthHandler = null;

export const setGlobalErrorHandler = (handler) => {
  globalErrorHandler = handler;
};

export const setGlobalAuthHandler = (handler) => {
  globalAuthHandler = handler;
};

// Health check function to verify backend connectivity
export const checkBackendHealth = async () => {
  try {
    // Create a separate axios instance for health check to avoid base URL issues
    const healthResponse = await axios.get('http://localhost:8080/health', {
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
      }
    });
    return { 
      success: true, 
      status: healthResponse.data.status,
      service: healthResponse.data.service 
    };
  } catch (error) {
    return { 
      success: false, 
      error: parseApiError(error).message 
    };
  }
};

// Request interceptor to add authentication token and request tracking
api.interceptors.request.use(
  (config) => {
    // Add request timestamp for timeout tracking
    config.metadata = { startTime: new Date() };
    
    // Add JWT token to Authorization header if available
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => {
    // Add response time to metadata
    if (response.config.metadata) {
      response.config.metadata.endTime = new Date();
      response.config.metadata.duration = response.config.metadata.endTime - response.config.metadata.startTime;
    }
    return response;
  },
  (error) => {
    // Parse the error using our error handler
    const parsedError = parseApiError(error);
    
    // Handle specific error types globally
    switch (parsedError.type) {
      case ERROR_TYPES.AUTHENTICATION:
        console.error('Authentication error - user needs to log in');
        if (globalAuthHandler) {
          globalAuthHandler(parsedError);
        }
        break;
        
      case ERROR_TYPES.NETWORK:
        console.error('Network error - connection issues');
        if (globalErrorHandler) {
          globalErrorHandler(parsedError);
        }
        break;
        
      case ERROR_TYPES.SERVER:
        console.error('Server error - backend issues');
        if (globalErrorHandler) {
          globalErrorHandler(parsedError);
        }
        break;
        
      default:
        // Let individual components handle other errors
        break;
    }
    
    // Attach parsed error info to the original error
    error.parsedError = parsedError;
    
    return Promise.reject(error);
  }
);

// Helper function to create requests with retry logic
export const createRetryableRequest = (requestFn, maxRetries = 3) => {
  return async (...args) => {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn(...args);
      } catch (error) {
        lastError = error;
        const parsedError = error.parsedError || parseApiError(error);
        
        // Only retry if error is retryable and we haven't exceeded max retries
        if (!parsedError.retryable || attempt === maxRetries) {
          throw error;
        }
        
        // Wait before retrying (exponential backoff)
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
        await new Promise(resolve => setTimeout(resolve, delay));
        
        console.log(`Retrying request (attempt ${attempt + 1}/${maxRetries})...`);
      }
    }
    
    throw lastError;
  };
};

export default api;