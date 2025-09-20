import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createItem } from '../../services/itemService';
import { useForm } from '../../hooks/useForm';
import { validationRules } from '../../utils/validation';
import { useToast } from '../../contexts/ToastContext';
import LoadingSpinner from '../common/LoadingSpinner';

const CreateItemForm = () => {
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const { showSuccess } = useToast();

  const {
    errors,
    isSubmitting,
    handleSubmit,
    getFieldProps,
    getFieldErrorProps,
    handleChange
  } = useForm(
    {
      name: '',
      description: '',
      starting_price: '',
      auction_end_time: '',
    },
    {
      name: validationRules.required('Item name'),
      description: [
        validationRules.required('Description'),
        validationRules.minLength(10, 'Description')
      ],
      starting_price: validationRules.price(),
      auction_end_time: validationRules.date()
    },
    {
      loadingKey: 'createItem',
      successMessage: 'Auction created successfully!'
    }
  );

  const onSubmit = async (formData) => {
    const itemData = {
      ...formData,
      starting_price: parseFloat(formData.starting_price),
      auction_end_time: new Date(formData.auction_end_time).toISOString(),
    };
    
    const createdItem = await createItem(itemData);
    
    setSuccess(true);
    showSuccess('Auction created successfully! Redirecting...');
    
    // Navigate to the created item's detail page after a short delay
    setTimeout(() => {
      navigate(`/items/${createdItem.id}`);
    }, 1500);
  };

  // Custom change handler to clear success state
  const handleFormChange = (e) => {
    if (success) setSuccess(false);
    handleChange(e);
  };

  // Get minimum datetime for auction end (1 hour from now)
  const getMinDateTime = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1);
    return now.toISOString().slice(0, 16);
  };

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-green-100 rounded-full">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-green-800 mb-2">Auction Created Successfully!</h3>
          <p className="text-green-700">Your item has been listed for auction. Redirecting to item details...</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <label htmlFor="name" className="form-label">
          Item Name *
        </label>
        <input
          type="text"
          id="name"
          {...getFieldProps('name')}
          onChange={handleFormChange}
          required
          disabled={isSubmitting}
          placeholder="Enter the name of your item"
          className={`form-input ${errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
        />
        {errors.name && (
          <p {...getFieldErrorProps('name')} className="form-error">
            {errors.name}
          </p>
        )}
      </div>
      
      <div>
        <label htmlFor="description" className="form-label">
          Description *
        </label>
        <textarea
          id="description"
          {...getFieldProps('description')}
          onChange={handleFormChange}
          required
          disabled={isSubmitting}
          placeholder="Describe your item in detail (minimum 10 characters)"
          rows="4"
          className={`form-input resize-none ${errors.description ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
        />
        {errors.description && (
          <p {...getFieldErrorProps('description')} className="form-error">
            {errors.description}
          </p>
        )}
      </div>
      
      <div>
        <label htmlFor="starting_price" className="form-label">
          Starting Price ($) *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-500 sm:text-sm">$</span>
          </div>
          <input
            type="number"
            id="starting_price"
            {...getFieldProps('starting_price')}
            onChange={handleFormChange}
            required
            disabled={isSubmitting}
            min="0.01"
            step="0.01"
            placeholder="0.00"
            className={`form-input pl-7 ${errors.starting_price ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
          />
        </div>
        {errors.starting_price && (
          <p {...getFieldErrorProps('starting_price')} className="form-error">
            {errors.starting_price}
          </p>
        )}
      </div>
      
      <div>
        <label htmlFor="auction_end_time" className="form-label">
          Auction End Date & Time *
        </label>
        <input
          type="datetime-local"
          id="auction_end_time"
          {...getFieldProps('auction_end_time')}
          onChange={handleFormChange}
          required
          disabled={isSubmitting}
          min={getMinDateTime()}
          className={`form-input ${errors.auction_end_time ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
        />
        {errors.auction_end_time && (
          <p {...getFieldErrorProps('auction_end_time')} className="form-error">
            {errors.auction_end_time}
          </p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Auction must end at least 1 hour from now (max 1 year)
        </p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4 pt-4">
        <button 
          type="button" 
          className="btn btn-secondary flex-1 sm:flex-none"
          onClick={() => navigate('/items')}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button 
          type="submit" 
          className="btn btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center">
              <LoadingSpinner size="small" className="mr-2" />
              Creating Auction...
            </div>
          ) : (
            'Create Auction'
          )}
        </button>
      </div>
    </form>
  );
};

export default CreateItemForm;