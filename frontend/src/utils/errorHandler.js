// Error handling utilities for consistent error management across the app

export const ERROR_TYPES = {
  NETWORK: 'NETWORK',
  VALIDATION: 'VALIDATION',
  AUTHENTICATION: 'AUTHENTICATION',
  AUTHORIZATION: 'AUTHORIZATION',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  SERVER: 'SERVER',
  UNKNOWN: 'UNKNOWN'
};

export const ERROR_MESSAGES = {
  NETWORK: 'Network error. Please check your connection and try again.',
  AUTHENTICATION: 'Authentication failed. Please log in again.',
  AUTHORIZATION: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  SERVER: 'Server error. Please try again later.',
  UNKNOWN: 'An unexpected error occurred. Please try again.',
  VALIDATION: 'Please check your input and try again.',
  CONFLICT: 'This action conflicts with existing data.'
};

/**
 * Parse error from API response and return standardized error object
 */
export const parseApiError = (error) => {
  // Network error (no response)
  if (!error.response) {
    return {
      type: ERROR_TYPES.NETWORK,
      message: ERROR_MESSAGES.NETWORK,
      originalError: error,
      retryable: true
    };
  }

  const { status, data } = error.response;
  let errorType = ERROR_TYPES.UNKNOWN;
  let message = ERROR_MESSAGES.UNKNOWN;
  let retryable = false;

  // Determine error type based on status code
  switch (status) {
    case 400:
      errorType = ERROR_TYPES.VALIDATION;
      message = data?.message || ERROR_MESSAGES.VALIDATION;
      break;
    case 401:
      errorType = ERROR_TYPES.AUTHENTICATION;
      message = data?.message || ERROR_MESSAGES.AUTHENTICATION;
      break;
    case 403:
      errorType = ERROR_TYPES.AUTHORIZATION;
      message = data?.message || ERROR_MESSAGES.AUTHORIZATION;
      break;
    case 404:
      errorType = ERROR_TYPES.NOT_FOUND;
      message = data?.message || ERROR_MESSAGES.NOT_FOUND;
      break;
    case 409:
      errorType = ERROR_TYPES.CONFLICT;
      message = data?.message || ERROR_MESSAGES.CONFLICT;
      break;
    case 500:
    case 502:
    case 503:
    case 504:
      errorType = ERROR_TYPES.SERVER;
      message = ERROR_MESSAGES.SERVER;
      retryable = true;
      break;
    default:
      errorType = ERROR_TYPES.UNKNOWN;
      message = data?.message || ERROR_MESSAGES.UNKNOWN;
  }

  return {
    type: errorType,
    message,
    status,
    originalError: error,
    retryable,
    details: data
  };
};

/**
 * Handle API errors with consistent logging and user feedback
 */
export const handleApiError = (error, showToast = null, customMessage = null) => {
  const parsedError = parseApiError(error);
  
  // Log error for debugging
  console.error('API Error:', {
    type: parsedError.type,
    message: parsedError.message,
    status: parsedError.status,
    originalError: error
  });

  // Show user-friendly message
  const userMessage = customMessage || parsedError.message;
  
  if (showToast) {
    if (parsedError.type === ERROR_TYPES.NETWORK || parsedError.retryable) {
      showToast(userMessage, 'error', 8000); // Longer duration for retryable errors
    } else {
      showToast(userMessage, 'error');
    }
  }

  return parsedError;
};

/**
 * Retry mechanism for failed requests
 */
export const withRetry = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const parsedError = parseApiError(error);
      
      // Only retry if error is retryable and we haven't exceeded max retries
      if (!parsedError.retryable || attempt === maxRetries) {
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }
  
  throw lastError;
};

/**
 * Create a wrapper for async operations with error handling
 */
export const createAsyncHandler = (showToast) => {
  return (fn, options = {}) => {
    const {
      loadingKey,
      successMessage,
      errorMessage,
      retries = 0,
      setLoading
    } = options;

    return async (...args) => {
      try {
        if (setLoading && loadingKey) {
          setLoading(loadingKey, true);
        }

        const result = retries > 0 
          ? await withRetry(() => fn(...args), retries)
          : await fn(...args);

        if (successMessage && showToast) {
          showToast(successMessage, 'success');
        }

        return result;
      } catch (error) {
        handleApiError(error, showToast, errorMessage);
        throw error;
      } finally {
        if (setLoading && loadingKey) {
          setLoading(loadingKey, false);
        }
      }
    };
  };
};