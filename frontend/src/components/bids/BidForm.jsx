import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useLoading } from '../../contexts/LoadingContext';
import { placeBid, validateBidAmount, formatCurrency } from '../../services/bidService';
import { handleApiError } from '../../utils/errorHandler';
import LoadingSpinner from '../common/LoadingSpinner';

const BidForm = ({ item, onBidSuccess, onBidError }) => {
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useToast();
  const { setLoading, isLoading } = useLoading();
  const [bidAmount, setBidAmount] = useState('');
  const [error, setError] = useState(null);
  
  const loading = isLoading('placeBid');

  // Don't show form if user is not authenticated
  if (!isAuthenticated) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="text-yellow-800 text-center">
          <strong>Please log in to place bids</strong>
        </div>
      </div>
    );
  }

  // Don't show form if user is the seller
  if (user && user.id === item.seller_id) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="text-blue-800 text-center">
          <strong>You cannot bid on your own auction</strong>
        </div>
      </div>
    );
  }

  // Don't show form if auction has ended
  const isEnded = new Date(item.auction_end_time) <= new Date();
  if (isEnded) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <div className="text-gray-600 text-center">
          <strong>This auction has ended</strong>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Clear previous error
    setError(null);
    
    // Validate bid amount
    const validationError = validateBidAmount(
      bidAmount, 
      item.current_highest_bid, 
      item.starting_price
    );
    
    if (validationError) {
      setError(validationError);
      showError(validationError);
      return;
    }

    try {
      setLoading('placeBid', true);
      
      const result = await placeBid(item.id, bidAmount);
      
      if (result.success) {
        setBidAmount('');
        setError(null);
        showSuccess(`Bid placed successfully for ${formatCurrency(bidAmount)}!`);
        
        if (onBidSuccess) {
          onBidSuccess(result.data);
        }
      } else {
        setError(result.error);
        showError(result.error);
        if (onBidError) {
          onBidError(result.error);
        }
      }
    } catch (err) {
      const parsedError = handleApiError(err, showError, 'Failed to place bid. Please try again.');
      setError(parsedError.message);
      
      if (onBidError) {
        onBidError(parsedError.message);
      }
    } finally {
      setLoading('placeBid', false);
    }
  };

  const handleAmountChange = (e) => {
    const value = e.target.value;
    // Allow only numbers and decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setBidAmount(value);
      // Clear error when user starts typing
      if (error) {
        setError(null);
      }
    }
  };

  const minimumBid = item.current_highest_bid || item.starting_price;
  const suggestedBid = minimumBid + 1;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Place Your Bid</h3>
      
      <div className="mb-4">
        <div className="text-sm text-gray-600 mb-2">
          Current highest bid: <span className="font-medium text-blue-600">
            {item.current_highest_bid ? formatCurrency(item.current_highest_bid) : 'No bids yet'}
          </span>
        </div>
        <div className="text-sm text-gray-600">
          Minimum bid: <span className="font-medium">
            {formatCurrency(minimumBid + 0.01)}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" data-testid="bid-form">
        <div>
          <label htmlFor="bidAmount" className="block text-sm font-medium text-gray-700 mb-2">
            Your Bid Amount
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-500 sm:text-sm">$</span>
            </div>
            <input
              type="text"
              id="bidAmount"
              value={bidAmount}
              onChange={handleAmountChange}
              placeholder={suggestedBid.toFixed(2)}
              className={`block w-full pl-7 pr-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                error ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={loading}
            />
          </div>
          {error && (
            <div className="mt-2 text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        <div className="flex space-x-3">
          <button
            type="button"
            onClick={() => setBidAmount(suggestedBid.toFixed(2))}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-md transition-colors text-sm font-medium"
            disabled={loading}
          >
            Suggest: {formatCurrency(suggestedBid)}
          </button>
          <button
            type="submit"
            disabled={loading || !bidAmount}
            className={`flex-1 py-2 px-4 rounded-md transition-colors font-medium ${
              loading || !bidAmount
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <LoadingSpinner size="small" className="mr-2 border-white" />
                Placing Bid...
              </div>
            ) : (
              'Place Bid'
            )}
          </button>
        </div>
      </form>

      <div className="mt-4 text-xs text-gray-500">
        <p>• Bids are binding and cannot be retracted</p>
        <p>• You will be notified if you are outbid</p>
        <p>• The highest bidder when the auction ends wins the item</p>
      </div>
    </div>
  );
};

export default BidForm;