import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY_SUMMARY = {
  itemsCount: 0,
  mrpTotal: 0,
  subtotal: 0,
  discount: 0,
  taxAmount: 0,
  deliveryCharge: 0,
  freeDeliveryThreshold: 499,
  finalAmount: 0,
  requiresPrescription: false,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [wishlist, setWishlist] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCartAndWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
      setWishlist([]);
      return;
    }
    setCartLoading(true);
    try {
      const [cartRes, wishRes] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setItems(cartRes.data.items || []);
      setSummary(cartRes.data.summary || EMPTY_SUMMARY);
      setWishlist(wishRes.data.items || []);
    } catch {
      // ignore if session expired
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCartAndWishlist();
  }, [fetchCartAndWishlist]);

  const addToCart = async (medicineId, quantity = 1) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to add medicines to your cart.');
      return false;
    }
    try {
      const { data } = await api.post('/cart', { medicineId, quantity });
      setItems(data.items || []);
      setSummary(data.summary || EMPTY_SUMMARY);
      toast.success(data.message || 'Added to cart');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add medicine to cart');
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const { data } = await api.put(`/cart/${itemId}`, { quantity });
      setItems(data.items || []);
      setSummary(data.summary || EMPTY_SUMMARY);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update quantity');
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      const { data } = await api.delete(`/cart/${itemId}`);
      setItems(data.items || []);
      setSummary(data.summary || EMPTY_SUMMARY);
      toast.info('Removed from cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove item');
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      setItems([]);
      setSummary(EMPTY_SUMMARY);
    } catch {
      // ignore
    }
  };

  const toggleWishlist = async (medicineId) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save items to your wishlist.');
      return;
    }
    try {
      const { data } = await api.post('/wishlist/toggle', { medicineId });
      setWishlist(data.items || []);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Wishlist update failed');
    }
  };

  const isInWishlist = (medicineId) => wishlist.some((m) => String(m._id) === String(medicineId));

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        wishlist,
        cartLoading,
        fetchCartAndWishlist,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
