/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Role } from '../types';
import { ShieldCheck, User as UserIcon, Tractor } from 'lucide-react';

interface LoginProps {
  onLogin: (name: string, phone: string, role: Role) => void;
  onAdminLogin: () => void;
}

export default function Login({ onLogin, onAdminLogin }: LoginProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('farmer');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && phone) {
      onLogin(name, phone, role);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-blue-600 p-10 text-white text-center">
          <Tractor size={48} className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold tracking-tight">ማህበር ኪራይ</h1>
          <p className="opacity-80 mt-2 font-medium">ወደ እርሻ ማሽኖች ኪራይ መድረክ እንኳን ደህና መጡ</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">ሙሉ ስም (Full Name)</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none bg-slate-50/50"
                placeholder="ስምዎን ያስገቡ..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">ስልክ ቁጥር (Phone Number)</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none bg-slate-50/50"
                placeholder="09..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">ተግባር (Role)</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRole('farmer')}
                  className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                    role === 'farmer' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 text-slate-500 bg-slate-50'
                  }`}
                >
                  <UserIcon size={24} className="mb-2" />
                  <span className="font-bold text-xs uppercase tracking-tight">ገበሬ (Farmer)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                    role === 'owner' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 text-slate-500 bg-slate-50'
                  }`}
                >
                  <Tractor size={24} className="mb-2" />
                  <span className="font-bold text-xs uppercase tracking-tight">ባለቤት (Owner)</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-blue-700 active:scale-[0.98] transition-all"
            >
              ይግቡ (Enter)
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <button
              onClick={onAdminLogin}
              className="inline-flex items-center space-x-2 text-slate-400 hover:text-blue-600 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <ShieldCheck size={14} />
              <span>የአስተዳዳሪ መግቢያ (Admin)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
