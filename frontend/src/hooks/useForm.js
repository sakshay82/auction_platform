import { useState, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { useLoading } from '../contexts/LoadingContext';
import { handleApiError } from '../utils/errorHandler';

export const useForm = (initialValues = {}, validationRules = {}, options = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { showError, showSuccess } = useToast();
  const { setLoading } = useLoading();
  
  const {
    validateOnChange = true,
    validateOnBlur = true,
    loadingKey,
    successMessage,
    errorMessage
  } = options;

  // Validate a single field
  const validateField = useCallback((name, value, allValues = values) => {
    if (!validationRules[name]) return null;
    
    const rules = Array.isArray(validationRules[name]) 
      ? validationRules[name] 
      : [validationRules[name]];
    
    for (const rule of rules) {
      const error = rule(value, allValues);
      if (error) return error;
    }
    
    return null;
  }, [validationRules, values]);

  // Validate all fields
  const validateForm = useCallback(() => {
    const newErrors = {};
    
    Object.keys(validationRules).forEach(name => {
      const error = validateField(name, values[name], values);
      if (error) {
        newErrors[name] = error;
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [validationRules, values, validateField]);

  // Handle input change
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setValues(prev => ({
      ...prev,
      [name]: newValue
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
    
    // Validate on change if enabled
    if (validateOnChange && touched[name]) {
      const error = validateField(name, newValue);
      if (error) {
        setErrors(prev => ({
          ...prev,
          [name]: error
        }));
      }
    }
  }, [errors, touched, validateOnChange, validateField]);

  // Handle input blur
  const handleBlur = useCallback((e) => {
    const { name, value } = e.target;
    
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));
    
    // Validate on blur if enabled
    if (validateOnBlur) {
      const error = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  }, [validateOnBlur, validateField]);

  // Handle form submission
  const handleSubmit = useCallback((onSubmit) => {
    return async (e) => {
      e.preventDefault();
      
      // Mark all fields as touched
      const allTouched = Object.keys(validationRules).reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {});
      setTouched(allTouched);
      
      // Validate form
      if (!validateForm()) {
        showError('Please fix the errors in the form');
        return;
      }
      
      try {
        setIsSubmitting(true);
        if (loadingKey) {
          setLoading(loadingKey, true);
        }
        
        await onSubmit(values);
        
        if (successMessage) {
          showSuccess(successMessage);
        }
        
      } catch (error) {
        handleApiError(error, showError, errorMessage);
      } finally {
        setIsSubmitting(false);
        if (loadingKey) {
          setLoading(loadingKey, false);
        }
      }
    };
  }, [values, validationRules, validateForm, showError, showSuccess, loadingKey, setLoading, successMessage, errorMessage]);

  // Reset form
  const reset = useCallback((newValues = initialValues) => {
    setValues(newValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  // Set field value programmatically
  const setValue = useCallback((name, value) => {
    setValues(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // Set field error programmatically
  const setError = useCallback((name, error) => {
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  }, []);

  // Clear specific error
  const clearError = useCallback((name) => {
    setErrors(prev => ({
      ...prev,
      [name]: null
    }));
  }, []);

  // Get field props for easy integration with inputs
  const getFieldProps = useCallback((name) => ({
    name,
    value: values[name] || '',
    onChange: handleChange,
    onBlur: handleBlur,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined
  }), [values, handleChange, handleBlur, errors]);

  // Get field error props
  const getFieldErrorProps = useCallback((name) => ({
    id: `${name}-error`,
    role: 'alert',
    className: 'field-error'
  }), []);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    validateForm,
    validateField,
    reset,
    setValue,
    setError,
    clearError,
    getFieldProps,
    getFieldErrorProps,
    isValid: Object.keys(errors).length === 0
  };
};