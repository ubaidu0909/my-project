import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Filter, Edit, Archive, Shield, Layers, Crosshair, 
    MoreHorizontal, Check, AlertCircle, Trash2 
} from 'lucide-react';
import clsx from 'clsx';
import { db } from '../lib/db';
import Modal from '../components/Modal';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Inventory({ showToast }) {
  const { formatPrice, convertToBase, currency } = useCurrency();
  const [activeTab, setActiveTab] = useState('weapons');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedShopFilter, setSelectedShopFilter] = useState('All');

  const tabs = [
    { id: 'weapons', label: 'Weapons', icon: Crosshair },
    { id: 'ammo', label: 'Ammunition', icon: Layers },
    { id: 'accessories', label: 'Accessories', icon: Shield },
    { id: 'warehouse', label: 'Warehouse Overview', icon: Archive },
  ];
  const [inventory, setInventory] = useState([]);
  const [shops, setShops] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ serial: '', name: '', category: 'Pistol', caliber: '', location: '', price: '', status: 'Available', qty: 1 });

  useEffect(() => { loadInventory(); }, []);

  const loadInventory = async () => {
    setIsLoading(true);
    const data = await db.getAll('inventory');
    const shopsData = await db.getAll('shops');
    setInventory(data);
    setShops(shopsData);
    setIsLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to permanently delete this item from inventory?")) {
      await db.delete('inventory', id);
      showToast('Item removed from inventory', 'success');
      loadInventory();
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await db.create('inventory', { ...formData, price: convertToBase(formData.price) });
    setIsModalOpen(false);
    setFormData({ serial: '', name: '', category: 'Pistol', caliber: '', location: selectedShopFilter !== 'All' ? selectedShopFilter : '', price: '', status: 'Available', qty: 1 });
    showToast('Item added to inventory', 'success');
    loadInventory();
  };

  const weapons = inventory.map(item => ({
    id: item.id, 
    serial: item.serial || item.serialNumber || 'N/A', 
    name: item.name || item.model || 'Unknown', 
    category: item.category || item.type || 'Other', 
    caliber: item.caliber || 'N/A', 
    location: item.location || 'Warehouse', 
    rawPrice: item.price, 
    price: formatPrice(item.price), 
    status: item.status || 'Available', 
    qty: item.qty || 1
  })).filter(w => w.category !== 'Ammunition' && (selectedShopFilter === 'All' || w.location === selectedShopFilter) && (w.name.toLowerCase().includes(searchTerm.toLowerCase()) || w.serial.toLowerCase().includes(searchTerm.toLowerCase())));

  const ammunition = inventory.filter(i => i.category === 'Ammunition').map(item => ({
    id: item.id, type: item.name, caliber: item.caliber, manf: item.serial || 'N/A', qty: item.qty || 0, location: item.location || 'Warehouse', status: item.status || 'Good', rawPrice: item.price
  })).filter(a => selectedShopFilter === 'All' || a.location === selectedShopFilter);

  const warehouseStats = [
    { title: 'Total Weapons in Storage', value: '2,405', trend: '+124 this month' },
    { title: 'Total Rounds (Ammo)', value: '145.2K', trend: '-5.2K since last audit' },
    { title: 'Last Full Audit', value: 'Oct 12, 2025', trend: 'Passed by ATF' },
  ];

  const getStatusStyle = (status) => {
    switch(status) {
      case 'Available': case 'Good': return 'bg-green-100 text-green-700 border-green-200';
      case 'Reserved': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Low': case 'Out of Stock': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Tabs Header */}
      <div className="flex overflow-x-auto custom-scrollbar gap-2 p-1.5 bg-slate-200/50 rounded-xl max-w-fit">
        {tabs.map(tab => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
              activeTab === tab.id 
                ? "bg-white text-primary-700 shadow-sm border border-slate-200/50" 
                : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content Area */}
      <div className="glass rounded-2xl animate-in fade-in slide-in-from-bottom-2 duration-300">
        
        {/* Controls Bar (Search/Filter/Add) - Exclude on Warehouse tab */}
        {activeTab !== 'warehouse' && (
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row gap-4 justify-between items-center bg-white/50 rounded-t-2xl">
            <div className="flex gap-4 w-full sm:w-auto flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all shadow-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select 
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm min-w-40"
                value={selectedShopFilter}
                onChange={e => setSelectedShopFilter(e.target.value)}
              >
                <option value="All">All Locations</option>
                {shops.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
              <button 
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center tooltip"
                title="Advanced Filters"
              >
                <Filter className="w-4 h-4" />
              </button>
            </div>
            
              <button 
                type="button"
                onClick={() => {
                  setFormData({...formData, category: activeTab === 'ammo' ? 'Ammunition' : 'Pistol'});
                  setIsModalOpen(true);
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
              </button>
          </div>
        )}

        {/* Modal for weapons added outside of tab condition so it mounts properly */}
        <Modal isOpen={isModalOpen} title={`Add New Weapon`} onClose={() => setIsModalOpen(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Serial Number(s)</label>
              <input type="text" className="w-full p-2 border border-slate-200 rounded text-sm placeholder:text-slate-300" placeholder="Optional for bulk items" value={formData.serial} onChange={e => setFormData({...formData, serial: e.target.value})} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Make & Model</label>
                <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assigned Shop (Location)</label>
                <select required className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})}>
                  <option value="">Select a shop...</option>
                  {shops.map(s => <option key={s.id} value={s.name}>{s.name} - {s.location}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                  <option>Pistol</option><option>Rifle</option><option>Shotgun</option><option>Ammunition</option><option>Accessory</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Caliber</label>
                <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.caliber} onChange={e => setFormData({...formData, caliber: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                <input required type="number" min="1" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.qty} onChange={e => setFormData({...formData, qty: parseInt(e.target.value) || 1})} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Price ({currency})</label>
                <input required type="number" step="0.01" min="0" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                 <select className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                  <option>Available</option><option>Reserved</option><option>Out of Stock</option>
                </select>
              </div>
            </div>
            <button type="submit" className="w-full bg-primary-600 text-white py-2 rounded font-medium hover:bg-primary-700 mt-2">Add to Inventory</button>
          </form>
        </Modal>

        {/* Dynamic Data Presentation based on Active Tab */}
        <div className="p-0 sm:p-2">
          
          {/* WEAPONS */}
          {activeTab === 'weapons' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Serial No.</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Make & Model</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Category</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Caliber</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Qty</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Location</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-center">Status</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Price</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right font-bold text-primary-600">Total Value</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {weapons.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4 text-sm font-mono font-medium text-slate-700">{item.serial}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-800">{item.name}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{item.category}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{item.caliber}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-700 text-right">{item.qty}</td>
                      <td className="px-6 py-4 text-sm text-slate-600 hover:text-primary-600 cursor-pointer">{item.location}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2.5 py-1 text-xs font-semibold border rounded-full whitespace-nowrap ${getStatusStyle(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800 text-right">{item.price}</td>
                      <td className="px-6 py-4 text-sm font-bold text-primary-700 text-right">{formatPrice(item.rawPrice * item.qty)}</td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button type="button" onClick={() => showToast('Edit record', 'info')} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit className="w-4 h-4" /></button>
                          <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded" title="Delete"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AMMO */}
          {activeTab === 'ammo' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Type / Manf</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Caliber</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Quantity</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Location</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-center">Stock status</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right font-bold text-primary-600">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ammunition.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-slate-800">{item.type}</div>
                        <div className="text-xs text-slate-500">{item.manf}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-medium">{item.caliber}</td>
                      <td className="px-6 py-4 text-sm font-mono text-slate-800 font-bold text-right">{item.qty}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{item.location}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2.5 py-1 text-xs font-semibold border rounded-full whitespace-nowrap flex items-center justify-center gap-1 w-20 mx-auto ${getStatusStyle(item.status)}`}>
                          {item.status === 'Good' ? <Check className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-primary-700 text-right">{formatPrice(item.rawPrice * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ACCESSORIES (Placeholder list) */}
          {activeTab === 'accessories' && (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-4">
              <Shield className="w-12 h-12 text-slate-300" />
              <div>
                <h3 className="text-lg font-medium text-slate-700">Accessories Inventory</h3>
                <p className="text-sm">Manage optics, holsters, and tactical gear.</p>
              </div>
              <button type="button" onClick={() => showToast('Importing catalog...', 'info')} className="mt-2 text-primary-600 font-medium hover:underline text-sm">
                Import from external catalog
              </button>
            </div>
          )}

          {/* WAREHOUSE OVERVIEW */}
          {activeTab === 'warehouse' && (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {warehouseStats.map((stat, i) => (
                  <div key={i} className="bg-slate-50 rounded-xl p-5 border border-slate-100/50 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                    <h3 className="text-3xl font-bold text-slate-800 mt-2 mb-1 drop-shadow-sm">{stat.value}</h3>
                    <p className="text-xs font-semibold text-primary-600">{stat.trend}</p>
                  </div>
                ))}
              </div>

              <h3 className="text-lg font-bold text-slate-800 mb-4 px-1">Bay Locations & Compliance</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(bay => (
                  <div key={bay} className="border border-slate-200 rounded-xl p-4 hover:border-primary-300 transition-colors group cursor-pointer bg-white">
                    <div className="flex justify-between items-start mb-3">
                      <span className="bg-slate-800 text-white text-xs font-bold px-2 py-1 rounded">BAY-{bay}0{bay}</span>
                      <span className="w-2 h-2 rounded-full bg-green-500 shadow-sm shadow-green-400 group-hover:animate-ping" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">Capacity: {(bay*20)}% full</p>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-slate-800 rounded-full" style={{ width: `${bay*20}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
