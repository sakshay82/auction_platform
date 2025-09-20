import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchItems, calculateTimeRemaining, formatCurrency } from '../../services/itemService';

const ItemList = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadItems = async () => {
      try {
        setLoading(true);
        setError(null);
        const itemsData = await fetchItems();
        setItems(itemsData);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load auction items');
        console.error('Error loading items:', err);
      } finally {
        setLoading(false);
      }
    };

    loadItems();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="text-lg text-gray-600">Loading auction items...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
        <div className="text-red-800">
          <strong>Error:</strong> {error}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-lg mb-4">No active auctions found</div>
        <p className="text-gray-400">Be the first to create an auction item!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => {
        const timeRemaining = calculateTimeRemaining(item.auction_end_time);
        const isEnded = timeRemaining === 'Ended';
        
        return (
          <div key={item.id} className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-semibold text-gray-900 truncate">
                  {item.name}
                </h3>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  isEnded 
                    ? 'bg-red-100 text-red-800' 
                    : 'bg-green-100 text-green-800'
                }`}>
                  {isEnded ? 'Ended' : 'Active'}
                </span>
              </div>
              
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {item.description}
              </p>
              
              <div className="space-y-2 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Starting Price:</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(item.starting_price)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Current Bid:</span>
                  <span className="font-medium text-blue-600">
                    {item.current_highest_bid 
                      ? formatCurrency(item.current_highest_bid)
                      : 'No bids yet'
                    }
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Time Remaining:</span>
                  <span className={`font-medium ${isEnded ? 'text-red-600' : 'text-green-600'}`}>
                    {timeRemaining}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Seller:</span>
                  <span className="text-sm text-gray-700">
                    {item.seller_name || `User ${item.seller_id}`}
                  </span>
                </div>
              </div>
              
              <Link
                to={`/items/${item.id}`}
                className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2 px-4 rounded-md transition-colors font-medium"
              >
                View Details
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ItemList;