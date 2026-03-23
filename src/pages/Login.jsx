import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, LogIn, AlertCircle } from 'lucide-react';
import clsx from 'clsx';

export default function Login({ onLogin, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Mock authentication with provided credentials
    setTimeout(() => {
      if ((email === 'working@farmsvault.com' || email === 'admin') && password === 'karachiarms@1212') {
        showToast('Login successful! Welcome back.', 'success');
        onLogin();
      } else {
        setError('Invalid credentials. Please check your email and password.');
        showToast('Access Denied', 'error');
        setIsLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 selection:bg-primary-500/30">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
        <div className="text-center mb-8">
          <div className="inline-flex p-4 rounded-2xl bg-primary-600/10 border border-primary-500/20 mb-4 shadow-2xl shadow-primary-500/20">
            <ShieldCheck className="w-12 h-12 text-primary-500" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">ArmsVault</h1>
          <p className="text-slate-400 mt-2 font-medium">Secure Inventory & Compliance Management</p>
        </div>

        <div className="glass-dark border border-white/10 p-8 rounded-3xl shadow-2xl backdrop-blur-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-300 ml-1">Email or Username</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-primary-500 transition-colors" />
                <input 
                  required
                  type="text" 
                  placeholder="admin@armsvault.com"
                  className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-300 ml-1">Secure Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-primary-500 transition-colors" />
                <input 
                  required
                  type="password" 
                  placeholder="••••••••"
                  className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button 
              disabled={isLoading}
              type="submit"
              className="w-full py-4 bg-primary-600 hover:bg-primary-500 text-white font-bold rounded-xl shadow-lg shadow-primary-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Sign In to Vault
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-500 uppercase tracking-widest font-bold">
            Authorized Personnel Only
          </p>
        </div>

        <div className="mt-8 text-center">
          <p className="text-slate-500 text-sm">
            Lost access? <a href="#" className="text-primary-500 hover:text-primary-400 font-bold transition-colors">Contact System Administrator</a>
          </p>
        </div>
      </div>
    </div>
  );
}
