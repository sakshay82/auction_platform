import { useState, useEffect } from 'react';
import { fetchBidHistory, formatCurrency } from '../../services/bidService';

const BidHistory = ({ itemId, refreshTrigger }) => {
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBidHistory();
  }, [itemId, refreshTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadBidHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await fetchBidHistory(itemId);
      
      if (result.success) {
        setBids(Array.isArray(result.bids) ? result.bids : []);
      } else {
        setError(result.error);
        setBids([]);
      }
    } catch (err) {
      setError('Failed to load bid history');
      setBids([]);
    } finally {
      setLoading(false);
    }
  };

  const formatBidTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
    } else if (diffInMinutes < 1440) { // Less than 24 hours
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Bid History</h3>
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading bid history...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Bid History</h3>
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-800 text-center">
            <strong>Error:</strong> {error}
          </div>
          <button
            onClick={loadBidHistory}
            className="mt-2 w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md transition-colors text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Bid History</h3>
        <button
          onClick={loadBidHistory}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
          title="Refresh bid history"
        >
          <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {!Array.isArray(bids) || bids.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-gray-500 mb-2">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
          </div>
          <div className="text-gray-600 font-medium">No bids yet</div>
          <div className="text-sm text-gray-500 mt-1">Be the first to place a bid!</div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 mb-3">
            {Array.isArray(bids) ? bids.length : 0} bid{(Array.isArray(bids) ? bids.length : 0) === 1 ? '' : 's'} placed
          </div>
          
          <div className="max-h-64 overflow-y-auto">
            {Array.isArray(bids) && bids.map((bid, index) => (
              <div
                key={bid.id}
                className={`flex justify-between items-center p-3 rounded-lg border ${
                  index === 0 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    index === 0 
                      ? 'bg-green-600 text-white' 
                      : 'bg-gray-400 text-white'
                  }`}>
                    {index === 0 ? '👑' : (index + 1)}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      {bid.bidder_name || `Bidder ${bid.bidder_id}`}
                      {index === 0 && (
                        <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                          Highest Bid
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {formatBidTime(bid.created_at)}
                    </div>
                  </div>
                </div>
                <div className={`text-right ${
                  index === 0 ? 'text-green-600' : 'text-gray-600'
                }`}>
                  <div className="font-bold text-lg">
                    {formatCurrency(bid.amount)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {Array.isArray(bids) && bids.length > 5 && (
            <div className="text-center pt-2 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                Showing all {Array.isArray(bids) ? bids.length : 0} bids
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BidHistory;