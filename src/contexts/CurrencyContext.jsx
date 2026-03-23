import React, { createContext, useContext, useState, useEffect } from 'react';

const CurrencyContext = createContext();

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(localStorage.getItem('arms_vault_currency') || 'USD');
  const [rates, setRates] = useState({ USD: 1 });
  const [loading, setLoading] = useState(true);

  // Focus on top currencies for the Dropdown
  const supportedCurrencies = ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'CAD', 'AUD', 'JPY', 'CNY', 'AED'];

  useEffect(() => {
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(res => res.json())
      .then(data => {
        if (data && data.rates) {
          setRates(data.rates);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch exchange rates:", err);
        setLoading(false);
      });
  }, []);

  const handleSetCurrency = (curr) => {
    setCurrency(curr);
    localStorage.setItem('arms_vault_currency', curr);
  };

  const formatPrice = (amountInUsd) => {
    // If the amount is stored with a $ sign historically, strip it
    const cleanAmount = typeof amountInUsd === 'string' ? amountInUsd.replace(/[^0-9.-]+/g, '') : amountInUsd;
    const value = parseFloat(cleanAmount) || 0;
    const rate = rates[currency] || 1;
    const converted = value * rate;
    
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: 2
      }).format(converted);
    } catch (e) {
      return `${currency} ${converted.toFixed(2)}`;
    }
  };

  const convertToBase = (localizedAmount) => {
    const value = parseFloat(localizedAmount) || 0;
    const rate = rates[currency] || 1;
    return value / rate;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency: handleSetCurrency, formatPrice, convertToBase, currencies: supportedCurrencies, rates, loading }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
