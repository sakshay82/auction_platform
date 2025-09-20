// Form validation utilities

export const validateRequired = (value, fieldName) => {
  if (!value || !value.toString().trim()) {
    return `${fieldName} is required`;
  }
  return null;
};

export const validateEmail = (email) => {
  if (!email) {
    return 'Email is required';
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address';
  }
  
  return null;
};

export const validatePassword = (password) => {
  if (!password) {
    return 'Password is required';
  }
  
  if (password.length < 6) {
    return 'Password must be at least 6 characters long';
  }
  
  return null;
};

export const validatePasswordMatch = (password, confirmPassword) => {
  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }
  
  return null;
};

export const validatePrice = (price) => {
  if (!price) {
    return 'Price is required';
  }
  
  const numPrice = parseFloat(price);
  if (isNaN(numPrice) || numPrice <= 0) {
    return 'Price must be a positive number';
  }
  
  if (numPrice > 999999.99) {
    return 'Price cannot exceed $999,999.99';
  }
  
  return null;
};

export const validateDate = (date) => {
  if (!date) {
    return 'Date is required';
  }
  
  const selectedDate = new Date(date);
  const now = new Date();
  
  if (selectedDate <= now) {
    return 'Date must be in the future';
  }
  
  // Check if date is too far in the future (1 year)
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
  
  if (selectedDate > oneYearFromNow) {
    return 'Auction end date cannot be more than 1 year from now';
  }
  
  return null;
};

// Enhanced validation with real-time feedback
export const createValidator = (rules) => {
  return (formData) => {
    const errors = {};
    
    Object.keys(rules).forEach(field => {
      const fieldRules = Array.isArray(rules[field]) ? rules[field] : [rules[field]];
      
      for (const rule of fieldRules) {
        const error = rule(formData[field], formData);
        if (error) {
          errors[field] = error;
          break; // Stop at first error for this field
        }
      }
    });
    
    return {
      errors,
      isValid: Object.keys(errors).length === 0
    };
  };
};

// Common validation rules
export const validationRules = {
  required: (fieldName) => (value) => validateRequired(value, fieldName),
  email: () => (value) => validateEmail(value),
  password: () => (value) => validatePassword(value),
  price: () => (value) => validatePrice(value),
  date: () => (value) => validateDate(value),
  minLength: (min, fieldName) => (value) => {
    if (value && value.length < min) {
      return `${fieldName} must be at least ${min} characters long`;
    }
    return null;
  },
  maxLength: (max, fieldName) => (value) => {
    if (value && value.length > max) {
      return `${fieldName} cannot exceed ${max} characters`;
    }
    return null;
  },
  custom: (validatorFn) => validatorFn
};