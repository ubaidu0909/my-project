import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, Store, Package, 
  AlertTriangle, DollarSign, Activity, BellRing, 
  CheckCircle, Clock, ShieldAlert, ArrowRight
} from 'lucide-react';
import clsx from 'clsx';
import { db } from '../lib/db';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Dashboard({ showToast, setCurrentPage }) {
  const { formatPrice, currency, rates } = useCurrency();
  const [stats, setStats] = useState([
    { title: 'Total Shops', value: '0', trend: 'No branches yet', icon: Store, colorClass: 'bg-blue-100 text-blue-600' },
    { title: 'Total Items', value: '0', trend: 'Empty inventory', icon: Package, colorClass: 'bg-indigo-100 text-indigo-600' },
    { title: 'Total Revenue', value: '$0', trend: 'No sales yet', icon: DollarSign, colorClass: 'bg-green-100 text-green-600' },
    { title: 'Compliance Alerts', value: '0', trend: 'No checks run', icon: AlertTriangle, colorClass: 'bg-red-100 text-red-600' }
  ]);
  const [inventoryData, setInventoryData] = useState([]);
  const [activities, setActivities] = useState([]);
  const [breakdown, setBreakdown] = useState([
    { label: 'Pistols', value: 0, color: 'bg-indigo-500' },
    { label: 'Rifles', value: 0, color: 'bg-blue-500' },
    { label: 'Shotguns', value: 0, color: 'bg-cyan-500' },
    { label: 'Ammunition', value: 0, color: 'bg-emerald-500' },
  ]);

  useEffect(() => {
    loadDashboard();
  }, [currency, rates]);

  const loadDashboard = async () => {
    const shopsData = await db.getAll('shops');
    const invData = await db.getAll('inventory');
    const salesData = await db.getAll('sales');
    const logs = await db.getAll('compliance_logs');
    
    const totalQty = invData.reduce((acc, i) => acc + (i.qty || 0), 0);
    
    setStats([
      { title: 'Total Shops', value: shopsData.length.toString(), trend: `${shopsData.filter(s => s.status === 'Pending').length} pending approval`, icon: Store, colorClass: 'bg-blue-100 text-blue-600' },
      { title: 'Total Items', value: totalQty.toString(), trend: `${invData.filter(i => i.qty <= 5).length} low stock items`, icon: Package, colorClass: 'bg-indigo-100 text-indigo-600' },
      { title: 'Total Revenue', value: formatPrice(salesData.filter(s => s.status !== 'Returned').reduce((acc, s) => acc + s.total, 0)), trend: `${salesData.filter(s => s.status !== 'Returned').length} successful sales`, icon: DollarSign, colorClass: 'bg-green-100 text-green-600' },
      { title: 'Compliance Alerts', value: logs.length.toString(), trend: `${logs.filter(l => l.status === 'Failed').length} unresolved issues`, icon: AlertTriangle, colorClass: 'bg-red-100 text-red-600' }
    ]);

    setInventoryData(shopsData.map(s => {
      const shopInv = invData.filter(i => i.location === s.name);
      const weapons = shopInv.filter(i => i.category !== 'Ammunition').reduce((acc, i) => acc + (i.qty || 0), 0);
      const ammo = shopInv.filter(i => i.category === 'Ammunition').reduce((acc, i) => acc + (i.qty || 0), 0);
      return {
        id: s.id, shop: s.name, weapons, ammo, status: s.status, stock: s.isActive ? 100 : 0
      };
    }));

    // Aggregate activities from multiple sources
    let allActs = [];
    salesData.forEach(s => allActs.push({ 
      id: s.id, type: 'sale', desc: `Sale processed for ${s.customer}`, time: new Date(s.date), icon: DollarSign, color: 'text-green-500 bg-green-100' 
    }));
    shopsData.forEach(s => allActs.push({ 
      id: s.id, type: 'shop', desc: `New shop branch "${s.name}" registered`, time: new Date(s.createdAt || Date.now()), icon: Store, color: 'text-blue-500 bg-blue-100' 
    }));
    invData.slice(-5).forEach(i => allActs.push({ 
      id: i.id, type: 'inventory', desc: `Added ${i.qty}x ${i.name} to ${i.location}`, time: new Date(i.createdAt || Date.now()), icon: Package, color: 'text-indigo-500 bg-indigo-100' 
    }));

    setActivities(allActs.sort((a,b) => b.time - a.time).slice(0, 5).map(a => ({
      ...a, time: a.time.toLocaleDateString()
    })));

    const totalQtyVal = totalQty || 1;
    setBreakdown([
      { label: 'Pistols', value: totalQty ? Math.round((invData.filter(i => i.category === 'Pistol').reduce((acc, i) => acc + (i.qty || 0), 0) / totalQtyVal) * 100) : 0, color: 'bg-indigo-500' },
      { label: 'Rifles', value: totalQty ? Math.round((invData.filter(i => i.category === 'Rifle').reduce((acc, i) => acc + (i.qty || 0), 0) / totalQtyVal) * 100) : 0, color: 'bg-blue-500' },
      { label: 'Shotguns', value: totalQty ? Math.round((invData.filter(i => i.category === 'Shotgun').reduce((acc, i) => acc + (i.qty || 0), 0) / totalQtyVal) * 100) : 0, color: 'bg-cyan-500' },
      { label: 'Ammunition', value: totalQty ? Math.round((invData.filter(i => i.category === 'Ammunition').reduce((acc, i) => acc + (i.qty || 0), 0) / totalQtyVal) * 100) : 0, color: 'bg-emerald-500' },
    ]);
  };

  const [systemAlerts, setSystemAlerts] = useState([]);

  const handleDismiss = (id) => {
    setSystemAlerts(prev => prev.filter(alert => alert.id !== id));
    showToast('Alert Dismissed', 'success');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-700 border-green-200';
      case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Low Stock': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStockColor = (percentage) => {
    if (percentage > 70) return 'bg-green-500';
    if (percentage > 30) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="glass rounded-2xl p-4 sm:p-5 relative overflow-hidden group hover:shadow-md transition-all flex flex-col justify-between min-h-[140px]">
            <div className="flex items-start justify-between gap-2 relative z-10 w-full mb-auto">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-tight">{stat.title}</p>
                <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight break-words" title={stat.value}>{stat.value}</h3>
              </div>
              <div className={`shrink-0 p-2.5 rounded-xl ${stat.colorClass} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-sm text-slate-600 relative z-10">
              {idx === 0 || idx === 1 || idx === 2 ? (
                <TrendingUp className="w-4 h-4 text-green-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500" />
              )}
              <span className="font-medium">{stat.trend}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Inventory Table + Analytics */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Inventory Table */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800">Shop Inventory Status</h3>
              <button 
                type="button"
                onClick={() => showToast('Report downloading...', 'info')}
                className="text-sm text-primary-600 font-medium hover:text-primary-700 transition-colors"
              >
                View Full Report
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="pb-3 text-sm font-semibold text-slate-500 uppercase tracking-wider">Shop</th>
                    <th className="pb-3 text-sm font-semibold text-slate-500 uppercase tracking-wider text-right">Weapons</th>
                    <th className="pb-3 text-sm font-semibold text-slate-500 uppercase tracking-wider text-right">Ammo</th>
                    <th className="pb-3 text-sm font-semibold text-slate-500 uppercase tracking-wider text-center">Status</th>
                    <th className="pb-3 text-sm font-semibold text-slate-500 uppercase tracking-wider text-center">Stock Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventoryData.length === 0 && (
                    <tr><td colSpan="5" className="py-8 text-center text-slate-500">No shop inventory tracking available yet.</td></tr>
                  )}
                  {inventoryData.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 font-medium text-slate-800">{row.shop}</td>
                      <td className="py-4 text-right text-slate-600">{row.weapons}</td>
                      <td className="py-4 text-right text-slate-600">{row.ammo}</td>
                      <td className="py-4 text-center">
                        <span className={`px-3 py-1 text-xs font-semibold border rounded-full ${getStatusBadge(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 w-32">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${getStockColor(row.stock)} rounded-full`} 
                              style={{ width: `${row.stock}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-500">{row.stock}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mini Analytics Charts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-800 mb-4">Sales This Week</h3>
              <div className="flex items-end justify-between h-32 gap-2 mt-4">
                {[40, 70, 45, 90, 65, 85, 100].map((h, i) => (
                  <div key={i} className="w-full bg-slate-100 rounded-t-sm relative group cursor-pointer hover:bg-slate-200 transition-colors">
                    <div 
                      className="absolute bottom-0 w-full bg-primary-500 rounded-t-sm transition-all duration-500 group-hover:bg-primary-600" 
                      style={{ height: `${h}%` }}
                    />
                    {/* Tooltip */}
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      {formatPrice(h*120)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center mt-3 text-xs font-medium text-slate-400">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
              </div>
            </div>

            <div className="glass rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-800 mb-4">Inventory Breakdown</h3>
              <div className="space-y-4">
                {breakdown.map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
                      <span>{item.label}</span>
                      <span>{item.value}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Timeline & Alerts */}
        <div className="space-y-6">
          
          {/* System Alerts */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <BellRing className="w-5 h-5 text-amber-500" /> System Alerts
            </h3>
            {systemAlerts.map(alert => (
              <div key={alert.id} className={clsx(
                "p-4 rounded-xl border flex gap-4 items-start shadow-sm",
                alert.type === 'danger' ? "bg-red-50/50 border-red-100" : "bg-amber-50/50 border-amber-100"
              )}>
                <div className={clsx(
                  "p-2 rounded-lg shrink-0",
                  alert.type === 'danger' ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                )}>
                  <alert.icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-slate-800">{alert.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alert.desc}</p>
                  <div className="flex gap-2 mt-3">
                    <button 
                      type="button"
                      onClick={() => showToast(`Resolving: ${alert.title}`, 'info')}
                      className="text-xs font-medium px-3 py-1.5 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 transition-colors"
                    >
                      View Details
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleDismiss(alert.id)}
                      className="text-xs font-medium px-3 py-1.5 text-slate-500 hover:bg-white hover:shadow-sm rounded-md transition-all"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {systemAlerts.length === 0 && (
              <div className="text-sm text-slate-500 p-4 border border-dashed rounded-xl border-slate-200 text-center">
                No active system alerts. All clear!
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary-500" /> Recent Activity
              </h3>
            </div>
            
            <div className="relative pl-6 space-y-6 border-l-2 border-slate-100 ml-3">
              {activities.length === 0 && (
                <div className="text-sm text-slate-500 py-4 text-center">No recent activity found.</div>
              )}
              {activities.map((act) => (
                <div key={act.id} className="relative group">
                  {/* Dot */}
                  <div className={clsx("absolute -left-[35px] flex items-center justify-center w-8 h-8 rounded-full border-4 border-white shadow-sm ring-1 ring-slate-100 group-hover:scale-110 transition-transform", act.color)}>
                    <act.icon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 leading-snug">
                      {act.desc.split(/(large|transfer|low|new)/i).map((part, i) => 
                        /^(large|transfer|low|new)$/i.test(part) ? <strong key={i} className="text-slate-900 font-bold">{part}</strong> : part
                      )}
                    </p>
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {act.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            
            <button 
              type="button"
              onClick={() => setCurrentPage('history')}
              className="w-full mt-6 py-2.5 text-sm font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
            >
              View Full Audit History
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
