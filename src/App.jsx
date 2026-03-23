import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Modal from './components/Modal';
import Toast from './components/Toast';

import Dashboard from './pages/Dashboard';
import Shops from './pages/Shops';
import Inventory from './pages/Inventory';
import Transfers from './pages/Transfers';
import Sales from './pages/Sales';
import Invoices from './pages/Invoices';
import Customers from './pages/Customers';
import Compliance from './pages/Compliance';
import History from './pages/History';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { CurrencyProvider } from './contexts/CurrencyContext';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(localStorage.getItem('arms_vault_auth') === 'true');

  const handleLogin = () => {
    localStorage.setItem('arms_vault_auth', 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('arms_vault_auth');
    setIsAuthenticated(false);
    window.location.href = '/'; // Force a clean refresh to login
  };
  const [toast, setToast] = useState(null); // { message, type }
  const [modalType, setModalType] = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });
  const openMainModal = () => setModalType('add_new');
  const refreshPage = () => showToast('Data refreshed successfully', 'info');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard showToast={showToast} setCurrentPage={setCurrentPage} />;
      case 'shops': return <Shops showToast={showToast} setCurrentPage={setCurrentPage} />;
      case 'inventory': return <Inventory showToast={showToast} />;
      case 'transfers': return <Transfers showToast={showToast} setCurrentPage={setCurrentPage} />;
      case 'sales': return <Sales showToast={showToast} />;
      case 'invoices': return <Invoices showToast={showToast} />;
      case 'customers': return <Customers showToast={showToast} />;
      case 'compliance': return <Compliance showToast={showToast} />;
      case 'history': return <History showToast={showToast} />;
      case 'settings': return <Settings showToast={showToast} />;
      default: return (
        <div className="flex items-center justify-center p-12 h-[50vh] flex-col gap-4">
          <div className="p-4 bg-slate-100 rounded-full animate-bounce">🚧</div>
          <p className="text-lg font-medium text-slate-500">Page '{currentPage}' is under construction</p>
        </div>
      );
    }
  };

  if (!isAuthenticated) {
    return (
      <CurrencyProvider>
        <Login onLogin={handleLogin} showToast={showToast} />
        {toast && (
          <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}
      </CurrencyProvider>
    );
  }

  return (
    <CurrencyProvider>
      <div className="flex bg-slate-50 min-h-screen text-slate-800 font-sans selection:bg-primary-500/30">
        <Sidebar 
          currentPage={currentPage} 
          setCurrentPage={setCurrentPage} 
          isOpen={isSidebarOpen} 
          setIsOpen={setIsSidebarOpen} 
          onLogout={handleLogout}
        />
        
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300 lg:ml-64 relative">
          <Topbar 
            currentPage={currentPage}
            setIsSidebarOpen={setIsSidebarOpen}
            onRefresh={refreshPage}
            onAddNew={openMainModal}
            showToast={showToast}
          />
          <div className="flex-1 p-4 lg:p-8 overflow-x-hidden">
            <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
              {renderPage()}
            </div>
          </div>
        </main>

        {/* Global System Components */}
        {toast && (
          <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}
        
        <Modal 
          isOpen={!!modalType} 
          title="Quick Actions" 
          onClose={() => setModalType(null)}
        >
          <div className="space-y-3">
            <p className="text-slate-500 mb-4 text-sm leading-relaxed">
              Select the type of record you wish to create. This will open the corresponding detailed form.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'shop', title: 'Register Shop', desc: 'Add a new retail branch' },
                { id: 'weapon', title: 'Add Weapon', desc: 'Register a new firearm' },
                { id: 'ammo', title: 'Add Ammunition', desc: 'Stock new ammo batch' },
                { id: 'transfer', title: 'Initiate Transfer', desc: 'Move stock between locations' }
              ].map(act => (
                <button 
                  key={act.id}
                  onClick={() => { setModalType(null); showToast(`${act.title} selected!`, 'info'); }} 
                  className="flex flex-col text-left px-4 py-3 border border-slate-200 hover:border-primary-400 bg-white hover:bg-slate-50 shadow-sm rounded-xl transition-all group"
                >
                  <span className="font-medium text-slate-800 group-hover:text-primary-600 transition-colors">{act.title}</span>
                  <span className="text-xs text-slate-400 mt-1">{act.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      </div>
    </CurrencyProvider>
  );
}

export default App;
