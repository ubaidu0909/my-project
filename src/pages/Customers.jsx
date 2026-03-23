import React, { useState, useEffect } from 'react';
import { Search, Plus, Users, ShieldAlert, ShieldCheck } from 'lucide-react';
import { db } from '../lib/db';
import clsx from 'clsx';
import Modal from '../components/Modal';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Customers({ showToast }) {
  const { formatPrice } = useCurrency();
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', license: '' });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setIsLoading(true);
    const data = await db.getAll('customers');
    setCustomers(data);
    setIsLoading(false);
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    const newCustomer = { ...formData, status: 'Active', totalSpent: 0 };
    const saved = await db.create('customers', newCustomer);
    setCustomers([...customers, saved]);
    setFormData({ name: '', email: '', phone: '', license: '' });
    setIsModalOpen(false);
    showToast('Customer created successfully', 'success');
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between glass p-4 rounded-xl">
        <div className="relative flex-1 max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Search customers..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all"
        >
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      <Modal isOpen={isModalOpen} title="Add New Customer" onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm focus:ring-primary-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input required type="email" className="w-full p-2 border border-slate-200 rounded text-sm focus:ring-primary-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <input required type="tel" className="w-full p-2 border border-slate-200 rounded text-sm focus:ring-primary-500" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">License (if any)</label>
            <input type="text" className="w-full p-2 border border-slate-200 rounded text-sm focus:ring-primary-500" placeholder="LTC-..." value={formData.license} onChange={e => setFormData({...formData, license: e.target.value || 'None'})} />
          </div>
          <button type="button" className="w-full bg-primary-600 text-white py-2 rounded font-medium hover:bg-primary-700 transition">Save Customer</button>
        </form>
      </Modal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-500 delay-100">
        {isLoading ? (
          <div className="col-span-full p-8 text-center text-slate-500">Loading directory...</div>
        ) : (
          filteredCustomers.map(customer => (
            <div key={customer.id} className="glass rounded-xl p-6 hover:shadow-lg transition-all flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div className="flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 font-bold flex items-center justify-center">
                    {customer.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">{customer.name}</h4>
                    <p className="text-xs text-slate-500">{customer.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-2 rounded border border-slate-100">
                  <span className="text-xs text-slate-500 block">Phone</span>
                  <span className="text-sm font-medium text-slate-700">{customer.phone}</span>
                </div>
                <div className="bg-slate-50 p-2 rounded border border-slate-100">
                  <span className="text-xs text-slate-500 block">Total Spent</span>
                  <span className="text-sm font-medium text-emerald-600">{formatPrice(customer.totalSpent)}</span>
                </div>
              </div>

              <div className="mt-auto border-t border-slate-100 pt-3 flex justify-between items-center">
                <span className={clsx(
                  "text-xs px-2 py-1 rounded flex items-center gap-1",
                  customer.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                )}>
                  {customer.status === 'Active' ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                  {customer.license !== 'None' ? customer.license : 'No License'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
