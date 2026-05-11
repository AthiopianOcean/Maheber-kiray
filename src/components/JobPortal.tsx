/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Briefcase, Send, CheckCircle, UserPlus, Users } from 'lucide-react';
import { LOCATIONS, MACHINERY_TYPES } from '../constants';
import { User } from '../types';

interface JobPortalProps {
  user: User;
  hiringJobs: any[];
}

export default function JobPortal({ user, hiringJobs }: JobPortalProps) {
  const [tab, setTab] = useState<'apply' | 'post' | 'list'>('apply');
  const [submitted, setSubmitted] = useState(false);
  
  // Application Form
  const [appForm, setAppForm] = useState({
    name: user.name || '',
    phone: user.phone || '',
    location: Object.values(LOCATIONS)[0][0],
    experience: ''
  });

  // Hiring Form
  const [hiringForm, setHiringForm] = useState({
    location: Object.values(LOCATIONS)[0][0],
    machineryType: 'tractor',
    description: ''
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'job_applications'), {
        ...appForm,
        userId: user.id,
        createdAt: new Date().toISOString()
      });
      setSubmitted(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'job_applications');
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'hiring_jobs'), {
        ...hiringForm,
        farmerId: user.id,
        farmerName: user.name,
        farmerPhone: user.phone,
        createdAt: new Date().toISOString()
      });
      setSubmitted(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'hiring_jobs');
    }
  };

  if (submitted) {
    return (
      <div className="max-w-md mx-auto bg-white p-12 rounded-3xl shadow-sm border border-orange-100 text-center">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} />
        </div>
        <h2 className="text-2xl font-bold mb-2">ተልኳል! (Submitted)</h2>
        <p className="text-gray-500">መረጃዎ ደርሶናል። በአጭር ጊዜ ውስጥ እናገኝዎታለን።</p>
        <button 
          onClick={() => setSubmitted(false)}
          className="mt-8 text-orange-600 font-bold underline"
        >
          ተመለስ (Go Back)
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <Briefcase className="text-orange-600" size={32} />
          <h1 className="text-3xl font-bold">የስራ ዕድል (Jobs)</h1>
        </div>
      </div>

      <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8">
        <button 
          onClick={() => setTab('list')}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all ${tab === 'list' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Briefcase size={18} />
          <span>ክፍት ስራዎች (Available Jobs)</span>
        </button>
        <button 
          onClick={() => setTab('apply')}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all ${tab === 'apply' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Users size={18} />
          <span>አመልክት (Apply)</span>
        </button>
        <button 
          onClick={() => setTab('post')}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all ${tab === 'post' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <UserPlus size={18} />
          <span>ቅጠሩ (Post Requirement)</span>
        </button>
      </div>
      
      {tab === 'list' && (
        <div className="space-y-6">
          <h2 className="text-xl font-bold mb-4">ክፍት የኦፕሬተር ስራዎች</h2>
          <div className="grid grid-cols-1 gap-4">
            {hiringJobs.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl text-center border border-dashed border-slate-200">
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም ክፍት ስራ የለም</p>
              </div>
            ) : (
              hiringJobs.sort((a,b) => b.createdAt.localeCompare(a.createdAt)).map((job, idx) => (
                <div key={job.id || `hiring-${idx}`} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:border-orange-200 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-lg text-slate-800">{MACHINERY_TYPES[job.machineryType as keyof typeof MACHINERY_TYPES]} ኦፕሬተር ይፈለጋል</h3>
                      <div className="flex items-center text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">
                        <Users size={12} className="mr-1 text-orange-500" />
                        <span>ደዋይ፡ {job.farmerName}</span>
                      </div>
                    </div>
                    <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">{job.location}</span>
                  </div>
                  <p className="text-slate-600 text-sm mb-6 leading-relaxed bg-slate-50 p-4 rounded-2xl italic border border-slate-100">
                    "{job.description}"
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                    <div className="flex flex-col">
                       <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">ለባለቤቱ ይደውሉ</span>
                       <span className="text-lg font-black text-orange-600 font-mono tracking-tighter">{job.farmerPhone}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{new Date(job.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'apply' && (
        <div className="bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-2">የማሽን ኦፕሬተርነት ማመልከቻ</h2>
          <p className="text-gray-500 mb-8 font-medium">የማሽን መንዳት ችሎታ እና ልምድ ካለዎት እዚህ ያመልክቱ።</p>

          <form onSubmit={handleApply} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">ሙሉ ስም</label>
                <input 
                  required
                  type="text"
                  className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all"
                  value={appForm.name}
                  onChange={e => setAppForm({...appForm, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">ስልክ ቁጥር</label>
                <input 
                  required
                  type="tel"
                  className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all"
                  value={appForm.phone}
                  onChange={e => setAppForm({...appForm, phone: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">የሚሰሩበት ቦታ</label>
              <select 
                className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all cursor-pointer"
                value={appForm.location}
                onChange={e => setAppForm({...appForm, location: e.target.value})}
              >
                {Object.entries(LOCATIONS).map(([region, cities]) => (
                  <optgroup key={region} label={region}>
                    {cities.map(city => <option key={city} value={city}>{city}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">የስራ ልምድ (Experience)</label>
              <textarea 
                required
                rows={4}
                className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all"
                placeholder="ያለዎትን የማሽን መንዳት ልምድ በዝርዝር ይግለጹ..."
                value={appForm.experience}
                onChange={e => setAppForm({...appForm, experience: e.target.value})}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-orange-600 text-white py-5 rounded-2xl font-black text-lg hover:bg-orange-700 transition-all flex items-center justify-center space-x-2 shadow-xl shadow-orange-100 active:scale-95"
            >
              <Send size={20} />
              <span>ማመልከቻ ላክ (Submit Application)</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'post' && (
        <div className="bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-2">ኦፕሬተር ለመቅጠር (Post a Requirement)</h2>
          <p className="text-gray-500 mb-8 font-medium">የማሽን መንዳት ባለሙያ ከፈለጉ እዚህ መመዝገብ ይችላሉ።</p>

          <form onSubmit={handlePost} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">የማሽን አይነት</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all cursor-pointer"
                  value={hiringForm.machineryType}
                  onChange={e => setHiringForm({...hiringForm, machineryType: e.target.value as any})}
                >
                  {Object.entries(MACHINERY_TYPES).map(([key, val]) => (
                    <option key={key} value={key}>{val}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">ቦታ (Location)</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all cursor-pointer"
                  value={hiringForm.location}
                  onChange={e => setHiringForm({...hiringForm, location: e.target.value})}
                >
                  {Object.entries(LOCATIONS).map(([region, cities]) => (
                    <optgroup key={region} label={region}>
                      {cities.map(city => <option key={city} value={city}>{city}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 font-mono uppercase tracking-widest text-[10px]">ተጨማሪ ዝርዝር (Requirement Details)</label>
              <textarea 
                required
                rows={4}
                className="w-full px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-orange-100/50 outline-none transition-all"
                placeholder="ምን አይነት ኦፕሬተር እየፈለጉ እንደሆነ ይግለጹ (ለምሳሌ፡ የ3 አመት ልምድ ያለው...)"
                value={hiringForm.description}
                onChange={e => setHiringForm({...hiringForm, description: e.target.value})}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-orange-600 text-white py-5 rounded-2xl font-black text-lg hover:bg-orange-700 transition-all flex items-center justify-center space-x-2 shadow-xl shadow-orange-100 active:scale-95"
            >
              <Send size={20} />
              <span>ጥያቄውን መዝግብ (Post Requirement)</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
