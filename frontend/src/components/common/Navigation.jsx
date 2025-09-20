import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Navigation = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
      setIsMobileMenuOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  return (
    <nav className="bg-primary-600 text-white shadow-lg relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link 
            to="/" 
            className="text-xl font-bold text-white hover:text-gray-200 transition-colors z-50 relative"
            onClick={closeMobileMenu}
          >
            Auction Platform
          </Link>
          
          {/* Mobile menu button */}
          <button 
            className="md:hidden p-2 rounded-md text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-white z-50 relative"
            onClick={toggleMobileMenu}
            aria-label="Toggle mobile menu"
            aria-expanded={isMobileMenuOpen}
          >
            <div className="w-6 h-6 flex flex-col justify-center items-center">
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 ${isMobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 mt-1 ${isMobileMenuOpen ? 'opacity-0' : ''}`}></span>
              <span className={`block w-5 h-0.5 bg-white transition-all duration-300 mt-1 ${isMobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
            </div>
          </button>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link 
              to="/items" 
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActivePath('/items') 
                  ? 'bg-primary-700 text-white' 
                  : 'text-white hover:bg-primary-700'
              }`}
            >
              Browse Auctions
            </Link>
            
            {isAuthenticated ? (
              <>
                <Link 
                  to="/create-item" 
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActivePath('/create-item') 
                      ? 'bg-primary-700 text-white' 
                      : 'text-white hover:bg-primary-700'
                  }`}
                >
                  Create Auction
                </Link>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-200">Hello, {user?.name}</span>
                  <button 
                    onClick={handleLogout} 
                    className="px-3 py-2 rounded-md text-sm font-medium text-white hover:bg-primary-700 transition-colors"
                    aria-label="Logout"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <Link 
                  to="/login" 
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActivePath('/login') 
                      ? 'bg-primary-700 text-white' 
                      : 'text-white hover:bg-primary-700'
                  }`}
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className={`px-4 py-2 rounded-md text-sm font-medium bg-primary-700 text-white hover:bg-primary-800 transition-colors ${
                    isActivePath('/register') ? 'ring-2 ring-white' : ''
                  }`}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
        
        {/* Mobile Navigation Menu */}
        <div className={`md:hidden transition-all duration-300 ease-in-out ${
          isMobileMenuOpen 
            ? 'max-h-96 opacity-100' 
            : 'max-h-0 opacity-0 overflow-hidden'
        }`}>
          <div className="px-2 pt-2 pb-3 space-y-1 bg-primary-600 border-t border-primary-500">
            <Link 
              to="/items" 
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActivePath('/items') 
                  ? 'bg-primary-700 text-white' 
                  : 'text-white hover:bg-primary-700'
              }`}
              onClick={closeMobileMenu}
            >
              Browse Auctions
            </Link>
            
            {isAuthenticated ? (
              <>
                <Link 
                  to="/create-item" 
                  className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    isActivePath('/create-item') 
                      ? 'bg-primary-700 text-white' 
                      : 'text-white hover:bg-primary-700'
                  }`}
                  onClick={closeMobileMenu}
                >
                  Create Auction
                </Link>
                <div className="border-t border-primary-500 pt-3 mt-3">
                  <div className="px-3 py-2 text-sm text-gray-200">Hello, {user?.name}</div>
                  <button 
                    onClick={handleLogout} 
                    className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-white hover:bg-primary-700 transition-colors"
                    aria-label="Logout"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="border-t border-primary-500 pt-3 mt-3 space-y-1">
                <Link 
                  to="/login" 
                  className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    isActivePath('/login') 
                      ? 'bg-primary-700 text-white' 
                      : 'text-white hover:bg-primary-700'
                  }`}
                  onClick={closeMobileMenu}
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className={`block px-3 py-2 rounded-md text-base font-medium bg-primary-700 text-white hover:bg-primary-800 transition-colors ${
                    isActivePath('/register') ? 'ring-2 ring-white' : ''
                  }`}
                  onClick={closeMobileMenu}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}
    </nav>
  );
};

export default Navigation;