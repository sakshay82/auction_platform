import api from './api';

/**
 * Place a bid on an auction item
 * @param {number} itemId - The ID of the item to bid on
 * @param {number} amount - The bid amount
 * @returns {Promise<Object>} Response with success status and data/error
 */
export const placeBid = async (itemId, amount) => {
  try {
    const response = await api.post(`/items/${itemId}/bid`, {
      amount: parseFloat(amount)
    });
    
    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error placing bid:', error);
    
    return {
      success: false,
      error: error.response?.data?.message || 'Failed to place bid'
    };
  }
};

/**
 * Fetch bid history for an auction item
 * @param {number} itemId - The ID of the item
 * @returns {Promise<Object>} Response with success status and bids data/error
 */
export const fetchBidHistory = async (itemId) => {
  try {
    const response = await api.get(`/items/${itemId}/bids`);
    
    return {
      success: true,
      bids: response.data?.bids || []
    };
  } catch (error) {
    console.error('Error fetching bid history:', error);
    
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to load bid history',
      bids: []
    };
  }
};

/**
 * Format currency for display
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Validate bid amount
 * @param {string|number} amount - The bid amount to validate
 * @param {number} currentHighestBid - The current highest bid
 * @param {number} startingPrice - The starting price of the item
 * @returns {string|null} Error message or null if valid
 */
export const validateBidAmount = (amount, currentHighestBid, startingPrice) => {
  if (!amount || amount.toString().trim() === '') {
    return 'Bid amount is required';
  }
  
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return 'Bid amount must be a positive number';
  }
  
  const minimumBid = currentHighestBid || startingPrice;
  if (numAmount <= minimumBid) {
    return `Bid must be higher than ${formatCurrency(minimumBid)}`;
  }
  
  // Check for reasonable maximum (prevent extremely large bids)
  if (numAmount > 1000000) {
    return 'Bid amount cannot exceed $1,000,000';
  }
  
  return null;
};