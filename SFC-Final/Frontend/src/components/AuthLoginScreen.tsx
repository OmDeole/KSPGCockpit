import React, { useState } from 'react';
import { Lock, LogIn, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { loginWithPassword, type AuthUser, type FiveSRole } from '../api/client';

interface AuthLoginScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

const PILOT_ACCOUNTS: Array<{
  role: FiveSRole;
  username: string;
  label: string;
  badgeClass: string;
}> = [
  { role: 'Operator', username: 'rahul.sharma', label: 'Rahul Sharma', badgeClass: 'bg-slate-100 text-slate-800 border-slate-300' },
  { role: 'Auditor', username: 'ketan.patil', label: 'Ketan Patil', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  { role: 'Area Leader', username: 'vijay.deshmukh', label: 'Vijay Deshmukh', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { role: '5S Champion', username: 'amit.mehta', label: 'Amit Mehta', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { role: 'Plant Head', username: 'rajesh.patil', label: 'Rajesh Patil', badgeClass: 'bg-purple-50 text-purple-800 border-purple-200' },
];

export default function AuthLoginScreen({ onAuthenticated }: AuthLoginScreenProps) {
  const [username, setUsername] = useState('amit.mehta');
  const [password, setPassword] = useState('Password@123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await loginWithPassword(username.trim(), password);
      onAuthenticated(result.user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickFillAccount = (acctUsername: string) => {
    setUsername(acctUsername);
    setPassword('Password@123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white p-6 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-600 rounded-xl shadow-lg shadow-blue-600/30">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold block">
                SHOPFLOOR MS · PHASE 0 AUTH
              </span>
              <h1 className="text-lg font-black uppercase tracking-tight">
                5S &amp; Shopfloor Portal Sign In
              </h1>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
              Username / Email / Employee Code
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. amit.mehta"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black uppercase tracking-wider font-mono flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/30 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{isSubmitting ? 'Authenticating...' : 'Sign In'}</span>
          </button>

          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="flex items-center space-x-1.5 text-[10px] font-mono font-bold uppercase text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Pilot Role Accounts (Password@123)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {PILOT_ACCOUNTS.map((acct) => (
                <button
                  key={acct.username}
                  type="button"
                  onClick={() => quickFillAccount(acct.username)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-left transition hover:opacity-90 cursor-pointer ${acct.badgeClass}`}
                >
                  <span className="font-bold flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{acct.label}</span>
                  </span>
                  <span className="font-mono text-[10px] font-black uppercase">
                    {acct.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
