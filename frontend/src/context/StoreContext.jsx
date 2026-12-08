import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({
    storeName: 'MedCare Pharmacy & Wellness',
    storeTagline: 'Trusted Online Pharmacy & Healthcare Store',
    storeAddress: '24, MG Road, Indiranagar, Bengaluru, Karnataka 560038',
    contactNumber: '+91 80 4123 7890',
    emailAddress: 'care@medcare.in',
    gstNumber: '29AABCM1234F1Z5',
    deliveryCharge: 49,
    freeDeliveryThreshold: 499,
  });
  const [categories, setCategories] = useState([]);

  const refreshStore = useCallback(async () => {
    try {
      const [settingsRes, catRes] = await Promise.all([
        api.get('/admin/store-settings/public'),
        api.get('/categories'),
      ]);
      if (settingsRes.data.settings) setSettings(settingsRes.data.settings);
      if (catRes.data.categories) setCategories(catRes.data.categories);
    } catch {
      // fallback defaults remain
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider value={{ settings, categories, refreshStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
