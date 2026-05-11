/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Home, Tractor, Calendar, Briefcase, Settings, LogOut, Info, ShieldCheck, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { ROLES } from '../constants';
import { User } from '../types';

interface SidebarProps {
  user: User | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  logout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ user, activeTab, setActiveTab, logout, isOpen, onClose }: SidebarProps) {
  const menuItems = [
    { id: 'marketplace', label: 'መነሻ ገጽ (Home)', icon: Home },
    { id: 'my-bookings', label: 'የእኔ ትዕዛዞች (Orders)', icon: Calendar },
    { id: 'jobs', label: 'የስራ ዕድል (Jobs)', icon: Briefcase },
    { id: 'weather', label: 'የአየር ሁኔታ (Weather)', icon: Sun },
    { id: 'about', label: 'ስለ እኛ (About)', icon: Info },
  ];

  if (user?.role === 'owner') {
    menuItems.splice(2, 0, { id: 'my-machinery', label: 'የእኔ መሣሪያዎች (Machinery)', icon: Tractor });
  }

  if (user?.role === 'admin') {
    menuItems.push({ id: 'admin-dashboard', label: 'አስተዳዳሪ (Admin)', icon: ShieldCheck });
  }

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    onClose();
  };

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <div className={`
        fixed left-0 top-0 h-screen bg-white text-slate-800 flex flex-col border-r border-slate-200 z-50 
        transition-transform duration-300 ease-in-out w-64
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-blue-600 tracking-tight">ማህበር ኪራይ</h1>
          <button onClick={onClose} className="md:hidden p-2 text-slate-400 hover:text-slate-600">
             <LogOut size={20} className="rotate-180" />
          </button>
        </div>

        <nav className="flex-1 mt-2 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`w-full flex items-center space-x-3 px-6 py-3 transition-all relative text-left ${
                activeTab === item.id 
                  ? 'bg-blue-50 text-blue-700 font-semibold border-r-4 border-blue-600' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <item.icon size={20} className={activeTab === item.id ? 'text-blue-600' : 'text-slate-400'} />
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

      <div className="p-6 mt-auto border-t border-slate-100 bg-slate-50/50">
        {user && (
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm shadow-sm border border-blue-200">
              {user.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{ROLES[user.role as keyof typeof ROLES]}</p>
            </div>
          </div>
        )}
        
        <button
          onClick={logout}
          className="w-full flex items-center space-x-3 px-3 py-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all text-xs font-bold uppercase tracking-widest group"
        >
          <LogOut size={16} className="group-hover:-translate-x-0.5 transition-transform" />
          <span>ውጣ (Logout)</span>
        </button>

        <div className="mt-6 bg-orange-100/50 border border-orange-200 p-3 rounded-xl">
          <div className="text-[9px] text-orange-600 font-black uppercase mb-1 tracking-tighter">የደንበኞች አገልግሎት</div>
          <div className="text-xs text-orange-900 font-bold">8614</div>
        </div>
      </div>
    </div>
    </>
  );
}
