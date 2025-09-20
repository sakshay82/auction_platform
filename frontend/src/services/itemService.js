import api from './api';

/**
 * Fetch all active auction items
 * @returns {Promise} Promise resolving to array of items
 */
export const fetchItems = async () => {
  try {
    const response = await api.get('/items');
    // Backend returns {items: [...]} so we need to extract the items array
    return response.data.items || [];
  } catch (error) {
    console.error('Error fetching items:', error);
    throw error;
  }
};

/**
 * Fetch specific item details by ID
 * @param {number} itemId - The ID of the item to fetch
 * @returns {Promise} Promise resolving to item details
 */
export const fetchItemById = async (itemId) => {
  try {
    const response = await api.get(`/items/${itemId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching item details:', error);
    throw error;
  }
};

/**
 * Calculate time remaining for an auction
 * @param {string} auctionEndTime - ISO string of auction end time
 * @returns {string} Human readable time remaining or "Ended"
 */
export const calculateTimeRemaining = (auctionEndTime) => {
  const now = new Date();
  const endTime = new Date(auctionEndTime);
  const timeDiff = endTime - now;

  if (timeDiff <= 0) {
    return 'Ended';
  }

  const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
};

/**
 * Create a new auction item
 * @param {Object} itemData - The item data to create
 * @param {string} itemData.name - Item name
 * @param {string} itemData.description - Item description
 * @param {number} itemData.starting_price - Starting price
 * @param {string} itemData.auction_end_time - Auction end time (ISO string)
 * @returns {Promise} Promise resolving to created item
 */
export const createItem = async (itemData) => {
  try {
    const response = await api.post('/items', itemData);
    // Backend returns {message: "...", item: {...}}, so extract the item
    return response.data.item || response.data;
  } catch (error) {
    console.error('Error creating item:', error);
    throw error;
  }
};

/**
 * Format currency amount
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};