import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useForm } from '../../hooks/useForm';
import { validationRules } from '../../utils/validation';
import LoadingSpinner from '../common/LoadingSpinner';

const LoginForm = () => {
  const { login, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const from = location.state?.from?.pathname || '/';

  const {
    errors,
    isSubmitting,
    handleSubmit,
    getFieldProps,
    getFieldErrorProps
  } = useForm(
    { email: '', password: '' },
    {
      email: validationRules.email(),
      password: validationRules.required('Password')
    },
    {
      loadingKey: 'login',
      errorMessage: 'Login failed. Please check your credentials.'
    }
  );

  const onSubmit = async (formData) => {
    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate(from, { replace: true });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
          <button 
            type="button" 
            onClick={clearError}
            className="ml-2 text-sm underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}
      
      <div>
        <label htmlFor="email" className="form-label">
          Email
        </label>
        <input
          type="email"
          id="email"
          {...getFieldProps('email')}
          required
          disabled={isSubmitting}
          className={`form-input ${errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
        />
        {errors.email && (
          <p {...getFieldErrorProps('email')} className="form-error">
            {errors.email}
          </p>
        )}
      </div>
      
      <div>
        <label htmlFor="password" className="form-label">
          Password
        </label>
        <input
          type="password"
          id="password"
          {...getFieldProps('password')}
          required
          disabled={isSubmitting}
          className={`form-input ${errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
        />
        {errors.password && (
          <p {...getFieldErrorProps('password')} className="form-error">
            {errors.password}
          </p>
        )}
      </div>
      
      <button 
        type="submit" 
        className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <div className="flex items-center justify-center">
            <LoadingSpinner size="small" className="mr-2" />
            Logging in...
          </div>
        ) : (
          'Login'
        )}
      </button>
      
      <p className="text-center text-sm text-gray-600">
        Don't have an account?{' '}
        <Link to="/register" className="text-primary-600 hover:text-primary-500 font-medium">
          Sign up here
        </Link>
      </p>
    </form>
  );
};

export default LoginForm;