import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Store, Package, ArrowRightLeft, 
  BarChart3, FileText, Users, ShieldCheck, ScrollText,
  PieChart, Activity, Settings, LogOut, ChevronLeft
} from 'lucide-react';
import clsx from 'clsx';
import { db } from '../lib/db';

const menuSections = [
  {
    title: 'Main',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
      { name: 'Shop Management', icon: Store, page: 'shops' },
      { name: 'Inventory', icon: Package, page: 'inventory' },
      { name: 'Stock Transfers', icon: ArrowRightLeft, page: 'transfers' },
    ]
  },
  {
    title: 'Operations',
    items: [
      { name: 'Sales', icon: BarChart3, page: 'sales' },
      { name: 'Invoices', icon: FileText, page: 'invoices' },
      { name: 'Customers', icon: Users, page: 'customers' },
      { name: 'Compliance', icon: ShieldCheck, page: 'compliance' },
      { name: 'Audit History', icon: ScrollText, page: 'history' },
    ]
  },

  {
    title: 'System',
    items: [
      { name: 'Reports', icon: PieChart, page: 'reports' },
      { name: 'Audit Log', icon: Activity, page: 'audit' },
      { name: 'Settings', icon: Settings, page: 'settings' },
    ]
  }
];

export default function Sidebar({ currentPage, setCurrentPage, isOpen, setIsOpen, onLogout }) {
  const [profile, setProfile] = useState({ name: 'Loading...', role: '', avatar: '??' });

  useEffect(() => {
    const fetchProfile = async () => {
      const data = await db.getProfile();
      setProfile(data);
    };
    fetchProfile();
    window.addEventListener('profileUpdated', fetchProfile);
    return () => window.removeEventListener('profileUpdated', fetchProfile);
  }, []);
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <aside className={clsx(
        "fixed top-0 left-0 z-40 h-screen w-64 bg-slate-900 text-slate-300 transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-center h-16 border-b border-slate-700/50 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-8 h-8 text-primary-500" />
            <span className="text-xl font-bold text-white tracking-wide">ArmsVault</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8 custom-scrollbar">
          {menuSections.map((section, idx) => (
            <div key={idx}>
              <h3 className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {section.title}
              </h3>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const isActive = currentPage === item.page;
                  return (
                    <li key={item.name}>
                      <button
                        onClick={() => {
                          setCurrentPage(item.page);
                          setIsOpen(false);
                        }}
                        className={clsx(
                          "w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors group",
                          isActive 
                            ? "bg-primary-600/10 text-primary-400" 
                            : "hover:bg-slate-800 hover:text-white"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <item.icon className={clsx("w-5 h-5", isActive ? "text-primary-500" : "text-slate-400 group-hover:text-slate-300")} />
                          <span className="font-medium text-sm">{item.name}</span>
                        </div>
                        {item.badge && (
                          <span className={clsx("px-2 py-0.5 rounded-full text-xs font-bold text-white", item.badgeColor)}>
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-700/50 p-4 shrink-0">
          <div 
            onClick={() => { setCurrentPage('settings'); setIsOpen(false); }}
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {profile.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{profile.name}</p>
              <p className="text-xs text-slate-400 truncate">{profile.role}</p>
            </div>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Secure System Sign-out?')) onLogout();
              }}
              className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all shrink-0 group/logout"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5 transition-transform group-hover/logout:scale-110" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
