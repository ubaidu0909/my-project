const API_URL = 'http://localhost:3001/api';

// Mock Async DB API using Local Disk Storage (via server.mjs)
export const db = {
  getAll: async (collection) => {
    try {
      const resp = await fetch(`${API_URL}/${collection}`);
      return await resp.json();
    } catch (e) {
      console.warn('Backend server not responding, please ensure "npm run dev" is running from root.');
      return [];
    }
  },
  
  getById: async (collection, id) => {
    const items = await db.getAll(collection);
    return items.find(item => item.id === String(id));
  },

  create: async (collection, data) => {
    const resp = await fetch(`${API_URL}/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await resp.json();
  },

  update: async (collection, id, data) => {
    const resp = await fetch(`${API_URL}/${collection}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await resp.json();
  },

  delete: async (collection, id) => {
    await fetch(`${API_URL}/${collection}/${id}`, { method: 'DELETE' });
    return true;
  },

  deleteWhere: async (collection, field, value) => {
    await fetch(`${API_URL}/${collection}/where/${field}/${value}`, { method: 'DELETE' });
    return true;
  },

  resetAll: async () => {
    await fetch(`${API_URL}/sys/reset`, { method: 'POST' });
    return true;
  },

  getProfile: async () => {
    try {
      const resp = await fetch(`${API_URL}/profile`);
      return await resp.json();
    } catch (e) {
      // Fallback for initial load before server is fully up
      return { name: 'Admin', email: 'admin@armsvault.local', role: 'System Admin', avatar: 'AD' };
    }
  },

  updateProfile: async (data) => {
    const resp = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await resp.json();
  },

  utils: {
    parsePrice: (priceStr) => {
      if (typeof priceStr === 'number') return priceStr;
      if (!priceStr) return 0;
      return parseFloat(String(priceStr).replace(/[^0-9.-]+/g, '')) || 0;
    }
  }
};
