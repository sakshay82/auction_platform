import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchItemById, calculateTimeRemaining, formatCurrency } from '../../services/itemService';
import { useAuth } from '../../contexts/AuthContext';
import BidForm from '../bids/BidForm';
import BidHistory from '../bids/BidHistory';

const ItemDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bidRefreshTrigger, setBidRefreshTrigger] = useState(0);
  const [successMessage, setSuccessMessage] = useState(null);
  const [bidError, setBidError] = useState(null);

  useEffect(() => {
    const loadItem = async () => {
      try {
        setLoading(true);
        setError(null);
        const itemData = await fetchItemById(id);
        setItem(itemData);
      } catch (err) {
        if (err.response?.status === 404) {
          setError('Auction item not found');
        } else {
          setError(err.response?.data?.message || 'Failed to load auction item');
        }
        console.error('Error loading item:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadItem();
    }
  }, [id]);

  // Clear messages after a delay
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (bidError) {
      const timer = setTimeout(() => setBidError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [bidError]);

  const handleBidSuccess = async (bidData) => {
    setSuccessMessage(`Bid placed successfully! Your bid of ${formatCurrency(bidData.amount)} is now the highest bid.`);
    setBidError(null);
    
    // Refresh the item data to show updated highest bid
    try {
      const itemData = await fetchItemById(id);
      setItem(itemData);
    } catch (err) {
      console.error('Error refreshing item data:', err);
    }
    
    // Trigger bid history refresh
    setBidRefreshTrigger(prev => prev + 1);
  };

  const handleBidError = (errorMessage) => {
    setBidError(errorMessage);
    setSuccessMessage(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-lg text-gray-600">Loading auction details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-red-50 border border-red-200 rounded-md p-6 text-center">
          <div className="text-red-800 mb-4">
            <strong>Error:</strong> {error}
          </div>
          <button
            onClick={() => navigate('/items')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Back to Auctions
          </button>
        </div>
      </div>
    );
  }

  if (!item) {
    return null;
  }

  const timeRemaining = calculateTimeRemaining(item.auction_end_time);
  const isEnded = timeRemaining === 'Ended';
  const auctionEndDate = new Date(item.auction_end_time);

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {item.name}
              </h1>
              <div className="flex items-center space-x-4">
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                  isEnded 
                    ? 'bg-red-100 text-red-800' 
                    : 'bg-green-100 text-green-800'
                }`}>
                  {isEnded ? 'Auction Ended' : 'Active Auction'}
                </span>
                <span className="text-sm text-gray-500">
                  Item #{item.id}
                </span>
              </div>
            </div>
            <button
              onClick={() => navigate('/items')}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Description */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
            <p className="text-gray-700 leading-relaxed">
              {item.description || 'No description provided.'}
            </p>
          </div>

          {/* Auction Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {/* Pricing Information */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pricing Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Starting Price:</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(item.starting_price)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Current Highest Bid:</span>
                  <span className="font-bold text-blue-600 text-lg">
                    {item.current_highest_bid 
                      ? formatCurrency(item.current_highest_bid)
                      : 'No bids yet'
                    }
                  </span>
                </div>
                {item.current_highest_bid && (
                  <div className="text-sm text-gray-500 pt-2 border-t border-gray-200">
                    {item.current_highest_bid > item.starting_price 
                      ? `${formatCurrency(item.current_highest_bid - item.starting_price)} above starting price`
                      : 'At starting price'
                    }
                  </div>
                )}
              </div>
            </div>

            {/* Auction Timing */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Auction Timing</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Time Remaining:</span>
                  <span className={`font-bold text-lg ${isEnded ? 'text-red-600' : 'text-green-600'}`}>
                    {timeRemaining}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Ends On:</span>
                  <span className="text-gray-900">
                    {auctionEndDate.toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">End Time:</span>
                  <span className="text-gray-900">
                    {auctionEndDate.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZoneName: 'short',
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Seller Information */}
          <div className="bg-blue-50 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Seller Information</h3>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">
                  {item.seller_name ? item.seller_name.charAt(0).toUpperCase() : 'U'}
                </span>
              </div>
              <div>
                <div className="font-medium text-gray-900">
                  {item.seller_name || `User ${item.seller_id}`}
                </div>
                <div className="text-sm text-gray-600">
                  Seller ID: {item.seller_id}
                </div>
              </div>
            </div>
          </div>

          {/* Success/Error Messages */}
          {successMessage && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <div className="text-green-800">{successMessage}</div>
              </div>
            </div>
          )}

          {bidError && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-red-800">{bidError}</div>
              </div>
            </div>
          )}

          {/* Bidding Interface */}
          {!isEnded && (
            <div className="mb-8">
              <BidForm 
                item={item} 
                onBidSuccess={handleBidSuccess}
                onBidError={handleBidError}
              />
            </div>
          )}

          {/* Bid History */}
          <div className="mb-8">
            <BidHistory 
              itemId={item.id} 
              refreshTrigger={bidRefreshTrigger}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => navigate('/items')}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-md transition-colors font-medium"
            >
              Back to All Auctions
            </button>
            
            {!isEnded && isAuthenticated && (
              <button
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-md transition-colors font-medium"
                onClick={() => {
                  // Scroll to bid form
                  const bidForm = document.querySelector('[data-testid="bid-form"]') || 
                                 document.querySelector('form');
                  if (bidForm) {
                    bidForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    const input = bidForm.querySelector('input[type="text"]');
                    if (input) {
                      input.focus();
                    }
                  }
                }}
              >
                Place Bid
              </button>
            )}
          </div>

          {/* Additional Information */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-sm text-gray-500 space-y-1">
              <div>Created: {new Date(item.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</div>
              {item.updated_at !== item.created_at && (
                <div>Last Updated: {new Date(item.updated_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemDetail;