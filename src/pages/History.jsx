import React, { useState, useEffect } from 'react';
import { Clock, DollarSign, Store, ArrowRightLeft, ShieldAlert, Activity, Package } from 'lucide-react';
import { db } from '../lib/db';
import { useCurrency } from '../contexts/CurrencyContext';

export default function History() {
  const { formatPrice } = useCurrency();
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setIsLoading(true);
    const sales = await db.getAll('sales');
    const logs = await db.getAll('compliance_logs');
    const transfers = await db.getAll('transfers');
    const shops = await db.getAll('shops');
    const inventory = await db.getAll('inventory');
    
    let allActivity = [];
    
    sales.forEach(sale => allActivity.push({
      id: `s-${sale.id}`, date: new Date(sale.date), type: 'Sale Transaction', 
      desc: sale.status === 'Returned' ? `Return processed for ${sale.customer}` : `Sale processed for ${sale.customer}`, 
      amount: sale.total, icon: DollarSign, color: sale.status === 'Returned' ? 'text-red-500 bg-red-100' : 'text-green-500 bg-green-100'
    }));

    inventory.filter(i => !i.fromTransfer).forEach(item => allActivity.push({
      id: `i-${item.id}`, date: new Date(item.createdAt || Date.now()), type: 'Inventory Addition', 
      desc: `Added ${item.qty}x ${item.name} to branch ${item.location}`, icon: Package, color: 'text-indigo-500 bg-indigo-100'
    }));

    logs.forEach(log => allActivity.push({
      id: `l-${log.id}`, date: new Date(log.date), type: 'Compliance Audit', 
      desc: `Audit ${log.type} resulted in status: ${log.status}`, icon: ShieldAlert, color: log.status === 'Failed' ? 'text-red-500 bg-red-100' : 'text-slate-500 bg-slate-100'
    }));

    transfers.forEach(tr => allActivity.push({
      id: `t-${tr.id}`, date: new Date(tr.date), type: 'Stock Transfer', 
      desc: `Transfer of ${tr.qty}x ${tr.product} from ${tr.from} to ${tr.to}. Status: ${tr.status}`, icon: ArrowRightLeft, color: 'text-amber-500 bg-amber-100'
    }));

    shops.forEach(sh => {
      const d = sh.createdAt ? new Date(sh.createdAt) : (sh.date ? new Date(sh.date) : new Date());
      allActivity.push({
        id: `sh-${sh.id}`, date: d, type: 'Shop Registration', 
        desc: `Branch "${sh.name}" registration is ${sh.status}`, icon: Store, color: 'text-blue-500 bg-blue-100'
      });
    });

    allActivity.sort((a, b) => b.date - a.date);
    
    setHistory(allActivity);
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between glass p-4 rounded-xl gap-4">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary-500" /> Complete System Audit History
        </h2>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Date Selector */}
          <input 
            type="date"
            className="px-3 py-2 bg-white/80 border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          {/* Sort Order */}
          <select 
            className="px-3 py-2 bg-white/80 border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer transition-all"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="newest">Newest First (Up &darr; Down)</option>
            <option value="oldest">Oldest First (Down &uarr; Up)</option>
          </select>

          {/* Search Bar */}
          <div className="relative flex-1 md:w-64">
            <input 
              type="text"
              placeholder="Search activities..."
              className="w-full pl-4 pr-10 py-2 bg-white/80 border border-slate-200 rounded-lg text-sm shadow-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6 min-h-[60vh]">
        {isLoading ? (
          <div className="text-slate-500 p-12 text-center animate-pulse font-medium">Compiling history...</div>
        ) : (
          <div className="space-y-4">
            {history.length === 0 ? (
              <div className="text-center text-slate-500 py-12">No historical events found.</div>
            ) : (
              history
                .filter(item => {
                  const matchesSearch = item.type.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                        item.desc.toLowerCase().includes(searchTerm.toLowerCase());
                  // Check date: toLocaleDateString() usually returns "MM/DD/YYYY" or similar, 
                  // but date input uses "YYYY-MM-DD".
                  // Let's use the actual Date object comparison or string prefix.
                  const itemDateStr = item.date.toISOString().split('T')[0];
                  const matchesDate = !dateFilter || itemDateStr === dateFilter;
                  return matchesSearch && matchesDate;
                })
                .sort((a, b) => {
                  if (sortOrder === 'newest') return b.date - a.date;
                  return a.date - b.date;
                })
                .map((item) => (
                <div key={item.id} className="flex gap-4 p-4 border border-slate-100 bg-white/50 rounded-xl hover:shadow-md hover:bg-white transition-all items-center group">
                  <div className={`p-3 rounded-xl shrink-0 ${item.color} group-hover:scale-110 transition-transform`}>
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="font-bold text-slate-800 truncate">{item.type}</h4>
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0 bg-slate-100 px-2 py-1 rounded-md">
                        <Clock className="w-3 h-3"/> {item.date.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
                  </div>
                  {item.amount && (
                    <div className="font-bold text-emerald-600 text-right shrink-0 ml-4">
                      {formatPrice(item.amount)}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
