import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, ShoppingCart, CheckCircle, Clock, Edit, RefreshCcw } from 'lucide-react';
import { db } from '../lib/db';
import clsx from 'clsx';
import Modal from '../components/Modal';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Sales({ showToast }) {
  const { formatPrice, convertToBase, currency, rates } = useCurrency();
  const [sales, setSales] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [shops, setShops] = useState([]);
  const [formData, setFormData] = useState({ 
    customer: '', phone: '', email: '', total: '', 
    paymentMethod: 'Card', itemId: '', shopName: '', qty: 1 
  });

  useEffect(() => {
    loadSales();
    loadContextData();
  }, []);

  const loadSales = async () => {
    setIsLoading(true);
    const data = await db.getAll('sales');
    setSales(data);
    setIsLoading(false);
  };

  const loadContextData = async () => {
    const invData = await db.getAll('inventory');
    const shopsData = await db.getAll('shops');
    setInventory(invData.filter(i => i.qty > 0));
    setShops(shopsData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalTotal = convertToBase(formData.total);
    
    if (editingSale) {
      const original = sales.find(s => s.id === editingSale);
      const updated = { ...original, 
        customer: formData.customer, 
        phone: formData.phone,
        total: finalTotal, 
        paymentMethod: formData.paymentMethod 
      };
      await db.update('sales', editingSale, updated);
      showToast('Sale record updated', 'success');
    } else {
      // 1. Create Sale Record
      const newSale = { 
        id: Math.floor(1000 + Math.random() * 9000).toString(), 
        customer: formData.customer,
        phone: formData.phone,
        email: formData.email,
        date: new Date().toISOString(),
        itemId: formData.itemId,
        location: formData.shopName,
        qty: formData.qty,
        total: finalTotal,
        status: 'Completed',
        paymentMethod: formData.paymentMethod
      };
      await db.create('sales', newSale);

      // 2. Reduce Inventory
      if (formData.itemId) {
        const item = inventory.find(i => i.id === formData.itemId);
        if (item) {
          await db.update('inventory', item.id, { qty: Math.max(0, item.qty - formData.qty) });
        }
      }

      // 3. Sync Customer
      const customers = await db.getAll('customers');
      let customer = customers.find(c => c.name === formData.customer || (formData.phone && c.phone === formData.phone));
      
      if (!customer) {
        await db.create('customers', {
          name: formData.customer,
          phone: formData.phone,
          email: formData.email || `${formData.customer.toLowerCase().replace(/\s/g, '')}@vault.local`,
          license: 'Pending',
          status: 'Active',
          totalSpent: finalTotal
        });
      } else {
        await db.update('customers', customer.id, { 
          totalSpent: (customer.totalSpent || 0) + finalTotal,
          phone: formData.phone || customer.phone,
          email: formData.email || customer.email
        });
      }

      showToast('Transaction completed and inventory updated', 'success');
    }

    setFormData({ customer: '', phone: '', email: '', total: '', paymentMethod: 'Card', itemId: '', shopName: '', qty: 1 });
    setEditingSale(null);
    setIsModalOpen(false);
    loadSales();
    loadContextData();
  };

  const openEditModal = (sale) => {
    const rate = rates ? rates[currency] || 1 : 1;
    setFormData({
      customer: sale.customer,
      phone: sale.phone || '',
      total: (sale.total * rate).toFixed(2),
      paymentMethod: sale.paymentMethod || 'Card'
    });
    setEditingSale(sale.id);
    setIsModalOpen(true);
  };

  const handleReturn = async (sale) => {
    if (sale.status === 'Returned') return showToast('This sale is already marked as returned', 'info');
    if (window.confirm(`Are you sure you want to process a return for Sale #${sale.id}?`)) {
      const updated = { ...sale, status: 'Returned' };
      await db.update('sales', sale.id, updated);
      showToast('Return processed successfully', 'success');
      loadSales();
    }
  };

  const filteredSales = sales.filter(sale => 
    sale.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between glass p-4 rounded-xl">
        <div className="flex flex-1 w-full gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by customer or ID..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <button 
          type="button"
          onClick={() => {
            setEditingSale(null);
            setFormData({ customer: '', phone: '', total: '', paymentMethod: 'Card' });
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          New Sale
        </button>
      </div>

      <Modal isOpen={isModalOpen} title={editingSale ? "Edit Sale" : "Record Sale"} onClose={() => { setIsModalOpen(false); setEditingSale(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Name</label>
              <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.customer} onChange={e => setFormData({...formData, customer: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Email</label>
              <input type="email" className="w-full p-2 border border-slate-200 rounded text-sm" placeholder="email@example.com" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input type="tel" className="w-full p-2 border border-slate-200 rounded text-sm" placeholder="+1..." value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
              <select className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.paymentMethod} onChange={e => setFormData({...formData, paymentMethod: e.target.value})}>
                <option value="Card">Credit Card</option>
                <option value="Cash">Cash</option>
                <option value="Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <hr className="border-slate-100" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Select Item</label>
              <select required className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.itemId} onChange={e => {
                const item = inventory.find(i => i.id === e.target.value);
                setFormData({
                  ...formData, 
                  itemId: e.target.value, 
                  shopName: item?.location || '',
                  total: item ? (item.price * (formData.qty || 1) * (rates ? rates[currency] : 1)).toFixed(2) : formData.total
                });
              }}>
                <option value="">Choose item...</option>
                {inventory.map(i => <option key={i.id} value={i.id}>{i.name} ({i.location}) - {formatPrice(i.price)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
              <input required type="number" min="1" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.qty} onChange={e => {
                const qty = parseInt(e.target.value) || 1;
                const item = inventory.find(i => i.id === formData.itemId);
                setFormData({
                  ...formData, 
                  qty,
                  total: item ? (item.price * qty * (rates ? rates[currency] : 1)).toFixed(2) : formData.total
                });
              }} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Total Sale Amount ({currency})</label>
            <input required type="number" min="0" step="0.01" className="w-full p-2 border border-slate-200 rounded text-sm font-bold text-emerald-600" value={formData.total} onChange={e => setFormData({...formData, total: e.target.value})} />
          </div>

          <button type="submit" className="w-full bg-primary-600 text-white py-2.5 rounded-lg font-bold hover:bg-primary-700 shadow-md transition-all active:scale-95">
            {editingSale ? "Update Record" : "Confirm & Complete Sale"}
          </button>
        </form>
      </Modal>

      {/* Sales Table */}
      <div className="glass rounded-xl overflow-hidden animate-in fade-in duration-500">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-primary-600" />
          <h3 className="font-bold text-slate-800">Recent Transactions</h3>
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 animate-pulse">Loading sales data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Customer Name</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Phone Number</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">ID</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{sale.customer}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {sale.phone || <span className="text-slate-300 italic text-xs">Not provided</span>}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">{new Date(sale.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">#{sale.id}</td>
                    <td className="px-6 py-4 font-bold text-emerald-600">{formatPrice(sale.total)}</td>
                    <td className="px-6 py-4">
                      <span className={clsx(
                        "px-2.5 py-1 text-xs font-medium rounded-full inline-flex items-center gap-1",
                        sale.status === 'Returned' ? "bg-red-100 text-red-700" : 
                        (sale.status === 'Completed' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700")
                      )}>
                        {sale.status === 'Returned' ? <RefreshCcw className="w-3 h-3" /> : 
                         (sale.status === 'Completed' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />)}
                        {sale.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button type="button" onClick={() => openEditModal(sale)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded" title="Edit Sale">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleReturn(sale)} className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded" title="Process Return">
                          <RefreshCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
