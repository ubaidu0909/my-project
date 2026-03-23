import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Send, Search, CheckCircle, XCircle, Clock } from 'lucide-react';
import clsx from 'clsx';
import { db } from '../lib/db';

export default function Transfers({ showToast, setCurrentPage }) {
  const [formData, setFormData] = useState({
    from: '',
    to: '',
    type: 'Weapon',
    qty: 1,
    serial: '',
    notes: '',
    itemId: ''
  });

  const [activeTab, setActiveTab] = useState('new');
  const [transfers, setTransfers] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [shops, setShops] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setIsLoading(true);
    const txData = await db.getAll('transfers');
    const invData = await db.getAll('inventory');
    const shopsData = await db.getAll('shops');
    setTransfers(txData);
    setInventory(invData);
    setShops(shopsData);
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const item = inventory.find(i => i.id === formData.itemId);
    const newTx = {
      id: 'TRX-' + Math.floor(1000 + Math.random() * 9000),
      date: new Date().toISOString(),
      from: formData.from,
      to: formData.to,
      itemId: formData.itemId,
      product: item ? `${item.name} (${item.serial || 'N/A'})` : 'Unknown Item',
      qty: parseInt(formData.qty) || 1,
      notes: formData.notes,
      status: 'Pending'
    };
    await db.create('transfers', newTx);
    showToast('Transfer submitted for approval', 'success');
    setFormData({ from: '', to: '', type: 'Weapon', qty: 1, serial: '', notes: '', itemId: '' });
    loadData();
  };

  const handleStatusUpdate = async (id, status, message) => {
    if (status === 'Completed') {
      const tx = transfers.find(t => t.id === id);
      const item = (await db.getAll('inventory')).find(i => i.id === tx.itemId);
      
      if (item && item.qty >= tx.qty) {
        if (item.qty === tx.qty) {
          // Move the entire record
          await db.update('inventory', item.id, { location: tx.to });
        } else {
          // Split the record: subtract from current, create new at destination
          await db.update('inventory', item.id, { 
            ...item, 
            id: undefined, 
            qty: tx.qty, 
            location: tx.to,
            createdAt: new Date().toISOString(),
            fromTransfer: true
          });
          await db.update('inventory', item.id, { qty: item.qty - tx.qty });
        }
      } else if (status === 'Completed') {
        return showToast('Insufficient stock for this transfer', 'error');
      }
    }
    
    await db.update('transfers', id, { status });
    showToast(message || `Transfer ${status}`, status === 'Completed' ? 'success' : 'error');
    loadData();
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Rejected': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Page Header Tabs */}
      <div className="flex gap-4 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('new')}
          className={clsx(
            "pb-3 text-sm font-semibold transition-colors relative border-b-2",
            activeTab === 'new' ? "text-primary-600 border-primary-600" : "text-slate-500 border-transparent hover:text-slate-700"
          )}
        >
          New Transfer
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={clsx(
            "pb-3 text-sm font-semibold transition-colors relative border-b-2 gap-2 flex items-center",
            activeTab === 'history' ? "text-primary-600 border-primary-600" : "text-slate-500 border-transparent hover:text-slate-700"
          )}
        >
          Transfer History 
          <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">1</span>
        </button>
      </div>

      {activeTab === 'new' ? (
        <div className="glass rounded-2xl p-6 sm:p-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="mb-8 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">Initiate Stock Transfer</h3>
              <p className="text-sm text-slate-500 mt-1">Move inventory securely between registered branches.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">From Location</label>
                <select 
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={formData.from}
                  onChange={e => setFormData({...formData, from: e.target.value})}
                  required
                >
                  <option value="">Select Origin...</option>
                  {shops.map(s => <option key={s.id} value={s.name}>{s.name} - {s.location}</option>)}
                </select>
              </div>

              <div className="hidden md:flex justify-center mt-6">
                <ArrowRightLeft className="w-5 h-5 text-slate-300" />
              </div>

              <div className="space-y-1.5 md:-ml-8 relative">
                <label className="text-sm font-medium text-slate-700">To Location</label>
                <select 
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={formData.to}
                  onChange={e => setFormData({...formData, to: e.target.value})}
                  required
                >
                  <option value="">Select Destination...</option>
                  {shops.filter(s => s.name !== formData.from).map(s => <option key={s.id} value={s.name}>{s.name} - {s.location}</option>)}
                </select>
              </div>
            </div>

            <hr className="border-slate-100" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Select Item to Transfer</label>
                <select 
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={formData.itemId}
                  onChange={e => setFormData({...formData, itemId: e.target.value})}
                  required
                >
                  <option value="">Choose item...</option>
                  {inventory.filter(i => i.location === formData.from && i.qty > 0).map(i => (
                    <option key={i.id} value={i.id}>{i.name} (Qty: {i.qty})</option>
                  ))}
                </select>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Quantity to Move</label>
                <input 
                  type="number" min="1"
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={formData.qty}
                  onChange={e => setFormData({...formData, qty: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Transfer Notes / Reason</label>
              <textarea 
                rows="3"
                placeholder="Details of transfer request..."
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
              />
            </div>

            <div className="pt-4 flex justify-end">
              <button 
                type="submit"
                className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold shadow-md shadow-primary-500/20 transition-all hover:-translate-y-0.5"
              >
                <Send className="w-4 h-4" />
                Submit Transfer Request
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex flex-col sm:flex-row items-center justify-between p-6 gap-4 border-b border-slate-100 bg-white/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400" /> Recent History
            </h3>
            <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
              {/* Date Filter */}
              <div className="relative">
                <input 
                  type="date"
                  className="pl-4 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 transition-all outline-none"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>

              {/* Sort Dropdown */}
              <select 
                className="pl-4 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 transition-all outline-none cursor-pointer"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="newest">Newest First (Up &darr; Down)</option>
                <option value="oldest">Oldest First (Down &uarr; Up)</option>
              </select>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Search TRx ID, product..."
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 transition-all outline-none"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">TRx ID</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Product Details</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Route (From / To)</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Qty</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Date</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-center">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers
                  .filter(tx => {
                    const matchesSearch = tx.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                          tx.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                          tx.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                          tx.to.toLowerCase().includes(searchTerm.toLowerCase());
                    const matchesDate = !dateFilter || tx.date.startsWith(dateFilter);
                    return matchesSearch && matchesDate;
                  })
                  .sort((a, b) => {
                    if (sortOrder === 'newest') return new Date(b.date) - new Date(a.date);
                    return new Date(a.date) - new Date(b.date);
                  })
                  .map((tx, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4 text-sm font-mono font-bold text-slate-700">{tx.id}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-800">{tx.product}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs text-red-500 font-semibold">{tx.from} &rarr;</span>
                        <span className="text-xs text-green-600 font-semibold">&rarr; {tx.to}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-700">{tx.qty}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{tx.date}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 text-xs font-semibold border rounded-full whitespace-nowrap ${getStatusBadge(tx.status)}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {tx.status === 'Pending' ? (
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          type="button"
                          onClick={() => handleStatusUpdate(tx.id, 'Completed', `Approved Transfer ${tx.id}`)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors tooltip"
                          title="Approve"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button 
                          type="button"
                          onClick={() => handleStatusUpdate(tx.id, 'Rejected', `Rejected Transfer ${tx.id}`)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors tooltip"
                          title="Reject"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                      ) : (
                        <span className="text-xs text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">Resolved</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
