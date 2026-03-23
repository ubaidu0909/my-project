import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, MoreVertical, MapPin, 
  Store, CheckCircle, XCircle, Edit, ExternalLink, Power 
} from 'lucide-react';
import clsx from 'clsx';
import { db } from '../lib/db';
import Modal from '../components/Modal';

export default function Shops({ showToast, setCurrentPage }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [shops, setShops] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '', owner: '', license: '' });

  useEffect(() => {
    loadShops();
  }, []);

  const loadShops = async () => {
    setIsLoading(true);
    const shopsData = await db.getAll('shops');
    const invData = await db.getAll('inventory');
    const salesData = await db.getAll('sales');
    
    const shapedData = shopsData.map(s => {
      const shopInv = invData.filter(i => i.location === s.name);
      const weapons = shopInv.filter(i => i.category !== 'Ammunition').reduce((acc, i) => acc + (i.qty || 0), 0);
      const ammo = shopInv.filter(i => i.category === 'Ammunition').reduce((acc, i) => acc + (i.qty || 0), 0);
      
      // Calculate revenue from sales attributed to this shop
      // Note: If sales don't have a 'shop' field yet, we might need to add it during checkout. 
      // For now, if we don't have it, we'll just show $0 or total if it's the only shop.
      const shopSales = salesData.filter(sale => sale.location === s.name || (salesData.length > 0 && shopsData.length === 1));
      const revenue = shopSales.filter(sale => sale.status !== 'Returned').reduce((acc, sale) => acc + sale.total, 0);

      return {
        ...s,
        stats: { 
          weapons, 
          ammo: ammo > 1000 ? `${(ammo/1000).toFixed(1)}k` : ammo, 
          sales: shopSales.length, 
          revenue: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(revenue) 
        },
        isActive: s.status === 'Active'
      };
    });
    setShops(shapedData);
    setIsLoading(false);
  };

  const pendingShops = shops.filter(s => s.status === 'Pending');
  const activeShops = shops.filter(s => s.status !== 'Pending');

  const filteredActiveShops = activeShops.filter(shop => {
    const matchesSearch = shop.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          shop.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || shop.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateShop = async (e) => {
    e.preventDefault();
    const newShop = {
      name: formData.name,
      location: formData.location,
      owner: formData.owner,
      license: formData.license || 'Pending',
      date: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };
    await db.create('shops', newShop);
    showToast('Shop registration submitted for approval', 'success');
    setIsModalOpen(false);
    setFormData({ name: '', location: '', owner: '', license: '' });
    loadShops();
  };

  const handleStatusChange = async (id, newStatus, message, type='success') => {
    await db.update('shops', id, { status: newStatus });
    showToast(message, type);
    loadShops();
  };
  
  const handleDelete = async (id, message) => {
    if (window.confirm("Are you sure you want to delete this shop? This action is permanent and cannot be reversed.")) {
       await db.delete('shops', id);
       showToast(message, 'error');
       loadShops();
    }
  };

  return (
    <div className="space-y-8">
      
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between glass p-4 rounded-xl">
        <div className="flex flex-1 w-full gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search shops by name or location..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="relative">
            <select 
              className="appearance-none pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all shadow-sm cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <button 
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Register Shop
        </button>
      </div>

      <Modal isOpen={isModalOpen} title="Register New Shop" onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleCreateShop} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Branch Name</label>
            <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
            <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Manager/Owner Name</label>
            <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.owner} onChange={e => setFormData({...formData, owner: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">License (Optional)</label>
            <input type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.license} onChange={e => setFormData({...formData, license: e.target.value})} />
          </div>
          <button type="submit" className="w-full bg-primary-600 text-white py-2 rounded font-medium hover:bg-primary-700 mt-2">Submit Application</button>
        </form>
      </Modal>

      {/* Pending Approvals Table */}
      {(statusFilter === 'All' || statusFilter === 'Pending') && pendingShops.length > 0 && (
        <div className="glass rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
          <div className="px-6 py-4 border-b border-slate-100 bg-amber-50/50 flex items-center justify-between">
            <h3 className="font-bold text-amber-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Pending Approvals ({pendingShops.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Shop Name</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Owner</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">License No.</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Submitted</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingShops.map((shop) => (
                  <tr key={shop.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{shop.name}</div>
                      <div className="text-xs text-slate-500">ID: #{shop.id}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-medium">{shop.owner}</td>
                    <td className="px-6 py-4 text-sm font-mono text-slate-500">{shop.license}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {shop.location}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">{shop.date}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          type="button"
                          onClick={() => handleStatusChange(shop.id, 'Active', `Approved ${shop.name}`)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors tooltip"
                          title="Approve"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button 
                          type="button"
                          onClick={() => handleDelete(shop.id, `Rejected ${shop.name}`)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors tooltip"
                          title="Reject"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Active Shops Grid */}
      <div>
        <h3 className="text-lg font-bold text-slate-800 mb-4 px-1">Registered Branches</h3>
        
        {filteredActiveShops.length === 0 ? (
          <div className="text-center py-12 glass rounded-xl text-slate-500">
            No shops found matching your criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredActiveShops.map((shop, i) => (
              <div 
                key={shop.id} 
                className={clsx(
                  "glass rounded-2xl p-6 transition-all duration-300 hover:shadow-lg group flex flex-col",
                  !shop.isActive && "opacity-75 grayscale-[0.2]"
                )}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-lg border border-primary-200 shadow-inner">
                      {shop.name.charAt(0)}{shop.name.split(' ')[1]?.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg group-hover:text-primary-600 transition-colors leading-tight">{shop.name}</h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" /> {shop.location}
                      </p>
                    </div>
                  </div>
                  <button type="button" className="text-slate-400 hover:text-slate-600 p-1">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>

                {/* Status Badge */}
                <div className="mb-6">
                  <span className={clsx(
                    "px-3 py-1 text-xs font-semibold border rounded-full inline-flex items-center gap-1.5 shadow-sm",
                    shop.status === 'Active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                  )}>
                    <span className={clsx("w-1.5 h-1.5 rounded-full", shop.status === 'Active' ? 'bg-green-500' : 'bg-slate-400')} />
                    {shop.status}
                  </span>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6 flex-1">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <p className="text-xs font-medium text-slate-500 mb-1">Weapons</p>
                    <p className="text-lg font-bold text-slate-800">{shop.stats.weapons}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <p className="text-xs font-medium text-slate-500 mb-1">Sales / Mo</p>
                    <p className="text-lg font-bold text-slate-800">{shop.stats.sales}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <p className="text-xs font-medium text-slate-500 mb-1">Ammo Stock</p>
                    <p className="text-lg font-bold text-slate-800">{shop.stats.ammo}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 hover:border-slate-200 transition-colors">
                    <p className="text-xs font-medium text-slate-500 mb-1">Revenue</p>
                    <p className="text-lg font-bold text-slate-800 text-green-600">{shop.stats.revenue}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-auto">
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => showToast('Opening details', 'info')}
                      className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors border border-transparent hover:border-primary-100"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleDelete(shop.id, 'Shop deleted successfully')}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleStatusChange(shop.id, shop.isActive ? 'Suspended' : 'Active', shop.isActive ? 'Shop suspended' : 'Shop activated', shop.isActive ? 'error' : 'success')}
                    className={clsx(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border",
                      shop.isActive 
                        ? "text-red-600 border-red-200 bg-red-50 hover:bg-red-100"
                        : "text-green-600 border-green-200 bg-green-50 hover:bg-green-100"
                    )}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {shop.isActive ? 'Suspend' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
