import React, { useState, useEffect } from 'react';
import { User, Database, AlertOctagon, Trash2, RefreshCw, CheckCircle } from 'lucide-react';
import { db } from '../lib/db';
import clsx from 'clsx';

export default function Settings({ showToast }) {
  const [activeTab, setActiveTab] = useState('profile');
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [profile, setProfile] = useState({ name: '', email: '', role: '', avatar: '' });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadShops();
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const data = await db.getProfile();
    setProfile(data);
  };

  const loadShops = async () => {
    const data = await db.getAll('shops');
    setShops(data);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const avatar = profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const updated = { ...profile, avatar };
    await db.updateProfile(updated);
    setProfile(updated);
    setIsSaving(false);
    showToast('Profile updated successfully!', 'success');
    // Force sidebar update if possible or notify app
    window.dispatchEvent(new Event('profileUpdated'));
  };

  const handleResetAll = async () => {
    if (window.confirm('⚠️ CRITICAL WARNING: This will permanently delete ALL data including shops, inventory, sales, and customers. This cannot be undone. Are you sure you want to proceed?')) {
      setIsResetting(true);
      await db.resetAll();
      showToast('System has been completely reset to factory defaults.', 'success');
      setTimeout(() => window.location.reload(), 1500);
    }
  };

  const handleResetShopInventory = async () => {
    if (!selectedShop) return showToast('Please select a shop first', 'error');
    
    const shop = shops.find(s => s.name === selectedShop);
    if (!shop) return;

    if (window.confirm(`Are you sure you want to clear ALL inventory items assigned to "${selectedShop}"? This action is permanent.`)) {
      setIsResetting(true);
      await db.deleteWhere('inventory', 'location', selectedShop);
      showToast(`Inventory for ${selectedShop} cleared successfully.`, 'success');
      setIsResetting(false);
      setSelectedShop('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between glass p-4 rounded-xl">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Database className="w-5 h-5 text-primary-500" /> System Settings & Management
        </h2>
      </div>

      <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
        <button 
          onClick={() => setActiveTab('profile')}
          className={clsx(
            "flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-semibold transition-all",
            activeTab === 'profile' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          <User className="w-4 h-4" /> Profile
        </button>
        <button 
          onClick={() => setActiveTab('reset')}
          className={clsx(
            "flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-semibold transition-all",
            activeTab === 'reset' ? "bg-white text-red-600 shadow-sm" : "text-slate-500 hover:text-red-500"
          )}
        >
          <AlertOctagon className="w-4 h-4" /> Data Reset
        </button>
      </div>

      <div className="glass rounded-2xl overflow-hidden min-h-[400px]">
        {activeTab === 'profile' ? (
          <form onSubmit={handleUpdateProfile} className="p-8 space-y-8 animate-in fade-in slide-in-from-left-4 duration-300">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center text-white text-3xl font-bold border-4 border-slate-100 shadow-lg">
                {profile.avatar || '??'}
              </div>
              <div className="flex-1">
                <label className="block text-sm font-bold text-slate-500 mb-1">Full Name</label>
                <input 
                  required
                  type="text" 
                  className="text-2xl font-bold text-slate-800 bg-transparent border-b border-slate-200 focus:border-primary-500 outline-none w-full pb-1"
                  value={profile.name}
                  onChange={e => setProfile({...profile, name: e.target.value})}
                />
                <div className="mt-2 flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded w-fit uppercase">
                  <CheckCircle className="w-3 h-3" /> Fully Verified Account
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="space-y-1">
                <label className="text-sm font-bold text-slate-500">Email Address</label>
                <input 
                  required
                  type="email" 
                  className="w-full p-3 bg-white border border-slate-200 rounded-lg text-slate-800 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                  value={profile.email}
                  onChange={e => setProfile({...profile, email: e.target.value})}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-bold text-slate-500">Professional Role</label>
                <input 
                  required
                  type="text" 
                  className="w-full p-3 bg-white border border-slate-200 rounded-lg text-slate-800 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                  value={profile.role}
                  onChange={e => setProfile({...profile, role: e.target.value})}
                />
              </div>
            </div>

            <div className="flex justify-between items-center bg-blue-50 border border-blue-100 rounded-xl p-4">
              <p className="text-sm text-blue-700 max-w-sm">
                <strong>Security:</strong> All profile changes are logged for ATF compliance and stored locally on this machine.
              </p>
              <button 
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-bold shadow-md shadow-primary-200 transition-all flex items-center gap-2"
              >
                <RefreshCw className={clsx("w-4 h-4", isSaving && "animate-spin")} />
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="p-8 space-y-10 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-100 rounded-xl text-red-600">
                <Trash2 className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-800">Global System Reset</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-lg">This will wipe your entire database and restore the application to its original state. All records, settings, and files will be deleted.</p>
                <button 
                  disabled={isResetting}
                  onClick={handleResetAll}
                  className="mt-4 px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-bold shadow-md shadow-red-200 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={clsx("w-4 h-4", isResetting && "animate-spin")} /> Reset All Database Data
                </button>
              </div>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-start gap-4">
              <div className="p-3 bg-slate-100 rounded-xl text-slate-600">
                <Database className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-800">Reset Specific Shop Inventory</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-lg">Targeted cleanup: Removes all weapons and ammunition assigned to a specific branch location while keeping the shop itself active.</p>
                
                <div className="mt-6 space-y-4 max-w-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Select Shop Branch</label>
                    <select 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
                      value={selectedShop}
                      onChange={(e) => setSelectedShop(e.target.value)}
                    >
                      <option value="">-- Choose shop to reset --</option>
                      {shops.map(s => <option key={s.id} value={s.name}>{s.name} ({s.location})</option>)}
                    </select>
                  </div>
                  <button 
                    disabled={!selectedShop || isResetting}
                    onClick={handleResetShopInventory}
                    className="w-full px-6 py-3 border-2 border-slate-200 text-slate-600 hover:border-red-600 hover:text-red-600 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:hover:border-slate-200 disabled:hover:text-slate-600"
                  >
                    Clear Inventory for "{selectedShop || '...'}"
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
