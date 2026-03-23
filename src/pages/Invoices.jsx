import React, { useState, useEffect } from 'react';
import { Search, Plus, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { db } from '../lib/db';
import clsx from 'clsx';
import Modal from '../components/Modal';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Invoices({ showToast }) {
  const { formatPrice, convertToBase, currency } = useCurrency();
  const [invoices, setInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ client: '', amount: '', dueDate: '' });

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    setIsLoading(true);
    const data = await db.getAll('invoices');
    setInvoices(data);
    setIsLoading(false);
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const newInvoice = { 
      id: 'INV-' + Math.floor(1000 + Math.random() * 9000), 
      client: formData.client,
      date: new Date().toISOString().split('T')[0],
      dueDate: formData.dueDate,
      amount: convertToBase(formData.amount),
      status: 'Pending'
    };
    const saved = await db.create('invoices', newInvoice);
    setInvoices([...invoices, saved]);
    setFormData({ client: '', amount: '', dueDate: '' });
    setIsModalOpen(false);
    showToast('Invoice generated successfully', 'success');
  };

  const filteredInvoices = invoices.filter(inv => 
    inv.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between glass p-4 rounded-xl">
        <div className="relative flex-1 max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Search invoices..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all"
        >
          <Plus className="w-4 h-4" /> Create Invoice
        </button>
      </div>

      <Modal isOpen={isModalOpen} title="Create Invoice" onClose={() => setIsModalOpen(false)}>
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Client Name / Business</label>
            <input required type="text" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.client} onChange={e => setFormData({...formData, client: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Amount ({currency})</label>
            <input required type="number" min="0" step="0.01" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
            <input required type="date" className="w-full p-2 border border-slate-200 rounded text-sm" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
          </div>
          <button type="submit" className="w-full bg-primary-600 text-white py-2 rounded font-medium hover:bg-primary-700">Generate Invoice</button>
        </form>
      </Modal>

      <div className="glass rounded-xl overflow-hidden animate-in fade-in duration-500">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-600" />
          <h3 className="font-bold text-slate-800">Billing & Invoices</h3>
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 animate-pulse">Loading invoices...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Invoice ID</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Client</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Issued / Due</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-slate-600">{inv.id}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{inv.client}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      <div>{inv.date}</div>
                      <div className="text-xs text-slate-400">Due: {inv.dueDate}</div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">{formatPrice(inv.amount)}</td>
                    <td className="px-6 py-4">
                      <span className={clsx(
                        "px-2.5 py-1 text-xs font-medium rounded-full inline-flex items-center gap-1",
                        inv.status === 'Paid' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {inv.status === 'Paid' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {inv.status}
                      </span>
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
