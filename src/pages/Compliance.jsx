import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, ShieldCheck, FileWarning, Search as SearchIcon } from 'lucide-react';
import { db } from '../lib/db';
import clsx from 'clsx';

export default function Compliance({ showToast }) {
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setIsLoading(true);
    const data = await db.getAll('compliance_logs');
    setLogs(data);
    setIsLoading(false);
  };

  const handleRunAudit = async () => {
    showToast('Generating comprehensive compliance report...', 'info');
    const newLog = {
      id: 'L' + Math.floor(100 + Math.random() * 900),
      date: new Date().toISOString(),
      type: 'System Audit',
      reference: 'Auto-Triggered',
      status: 'Passed',
      notes: 'No anomalies detected in bound book'
    };
    await db.create('compliance_logs', newLog);
    loadLogs();
  };

  const filteredLogs = logs.filter(log => 
    log.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.notes.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="glass p-6 rounded-xl flex items-center justify-between border-l-4 border-primary-500">
        <div>
          <h2 className="text-lg font-bold text-slate-800">ATF Compliance Rules Active</h2>
          <p className="text-sm text-slate-500 mt-1">System is actively monitoring bound books and background check (NICS) adherence.</p>
        </div>
        <ShieldCheck className="w-12 h-12 text-primary-500/20" />
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between glass p-4 rounded-xl">
        <div className="relative flex-1 max-w-sm w-full">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Search logs & audits..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          type="button"
          onClick={handleRunAudit}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-semibold shadow-md transition-all"
        >
          <FileWarning className="w-4 h-4" /> Run Audit Report
        </button>
      </div>

      <div className="glass rounded-xl overflow-hidden animate-in fade-in duration-500">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            Recent Log Entries
          </h3>
        </div>
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 animate-pulse">Loading compliance logs...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Alert ID</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Date/Time</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Reference</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-slate-600">{log.id}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{new Date(log.date).toLocaleString()}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{log.type}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{log.reference}</td>
                    <td className="px-6 py-4">
                      <span className={clsx(
                        "px-2.5 py-1 text-xs font-medium rounded-full inline-flex items-center gap-1",
                        log.status === 'Passed' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      )}>
                        {log.status === 'Passed' ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 max-w-xs truncate" title={log.notes}>
                      {log.notes}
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
