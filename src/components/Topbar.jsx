import React, { useState, useEffect, useRef } from 'react';
import { Menu, Bell, RefreshCw, Plus, Package, Store, ShieldAlert } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { db } from '../lib/db';

export default function Topbar({ currentPage, setIsSidebarOpen, onRefresh, onAddNew, showToast }) {
  const { currency, setCurrency, currencies } = useCurrency();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    loadNotifications();
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    const shops = await db.getAll('shops');
    const inv = await db.getAll('inventory');
    const logs = await db.getAll('compliance_logs');
    
    const alerts = [];
    
    const pendingShops = shops.filter(s => s.status === 'Pending').length;
    if (pendingShops > 0) alerts.push({ id: 'shops', title: 'Pending Shops', desc: `${pendingShops} branch(es) awaiting approval.`, icon: Store, color: 'text-blue-600 bg-blue-50 border-blue-100' });

    const lowStock = inv.filter(i => i.qty <= 5).length;
    if (lowStock > 0) alerts.push({ id: 'inv', title: 'Low Stock', desc: `${lowStock} item(s) running critically low.`, icon: Package, color: 'text-amber-600 bg-amber-50 border-amber-100' });

    const failedLogs = logs.filter(l => l.status === 'Failed').length;
    if (failedLogs > 0) alerts.push({ id: 'comp', title: 'Compliance Issues', desc: `${failedLogs} unresolved compliance failure(s).`, icon: ShieldAlert, color: 'text-red-600 bg-red-50 border-red-100' });

    setNotifications(alerts);
  };
  const formatPageName = (page) => {
    return page.charAt(0).toUpperCase() + page.slice(1);
  };

  const pageName = formatPageName(currentPage);

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-16 px-4 bg-white/80 backdrop-blur-md border-b border-slate-200 lg:px-8">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-lg lg:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight sm:text-2xl">
            {pageName}
          </h1>
          <div className="hidden sm:flex items-center text-sm text-slate-500 font-medium">
            <span>ArmsVault</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="text-primary-600">{pageName}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button 
          onClick={onRefresh}
          className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-full transition-colors group"
          title="Refresh Data"
        >
          <RefreshCw className="w-5 h-5 group-hover:-rotate-180 transition-transform duration-500 ease-out" />
        </button>

        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 border-2 border-white"></span>
              </span>
            )}
          </button>
          
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="font-bold text-slate-800">Notifications</h3>
                <span className="text-xs font-semibold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{notifications.length} New</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">You're all caught up!</div>
                ) : (
                  notifications.map(alert => (
                    <div key={alert.id} className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-3 last:border-0 cursor-pointer" onClick={() => setShowDropdown(false)}>
                      <div className={`p-2 rounded-lg border shrink-0 ${alert.color}`}>
                        <alert.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-800">{alert.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5 leading-snug">{alert.desc}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {notifications.length > 0 && (
                <div 
                  className="p-3 bg-slate-50 border-t border-slate-100 text-center text-sm font-semibold text-primary-600 hover:text-primary-700 cursor-pointer transition-colors"
                  onClick={() => { loadNotifications(); showToast('Notifications refreshed', 'success'); }}
                >
                  Refresh Alerts
                </div>
              )}
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block"></div>

        <select 
          value={currency} 
          onChange={(e) => setCurrency(e.target.value)}
          className="hidden sm:block text-sm border border-slate-200 rounded-md px-2 py-1.5 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer hover:bg-slate-100 transition-colors"
        >
          {currencies.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <button 
          onClick={onAddNew}
          className="hidden sm:flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-lg shadow-sm shadow-primary-500/30 transition-all hover:shadow-md hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New</span>
        </button>
        <button 
          onClick={onAddNew}
          className="flex sm:hidden p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg shadow-sm shadow-primary-500/30 transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
