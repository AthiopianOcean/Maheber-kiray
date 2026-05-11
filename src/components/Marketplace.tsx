/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Machinery, User, Booking } from '../types';
import { MACHINERY_TYPES, LOCATIONS } from '../constants';
import { Search, MapPin, Star, Calendar as CalendarIcon, Info, ChevronRight, Plus, AlertTriangle } from 'lucide-react';
import { toEthiopian } from 'ethiopian-date';

interface MarketplaceProps {
  machinery: Machinery[];
  bookings: Booking[];
  user: User;
  onBook: (m: Machinery, date: string) => void;
  onAddMachinery: (m: Omit<Machinery, 'id'>) => void;
}

const MACHINERY_IMAGES: Record<string, string> = {
  tractor: 'https://images.unsplash.com/photo-1595841696677-54897f28bc12?w=800&q=80', // High quality tractor
  drone: 'https://images.unsplash.com/photo-1527336355821-832a2164a387?w=800&q=80', // Agriculture drone
  harvester: 'https://images.unsplash.com/photo-1592919016334-539352e424d9?w=800&q=80', // Combine harvester
  other: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=800&q=80' // Tiller/Other tech
};

export default function Marketplace({ machinery, bookings, user, onBook, onAddMachinery }: MarketplaceProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [filterRegion, setFilterRegion] = useState<string>('all');
  const [filterLoc, setFilterLoc] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMachine, setSelectedMachine] = useState<Machinery | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  
  // Registration State
  const [isRegistering, setIsRegistering] = useState(false);
  const [regData, setRegData] = useState({
    type: 'tractor',
    location: '',
    price: 0,
    description: ''
  });

  const filtered = machinery.filter(m => {
    const matchesType = filterType === 'all' || m.type === filterType;
    const matchesLoc = filterLoc === 'all' || m.location === filterLoc;
    
    // If region is selected but specific location is 'all', match any locality in that region
    const matchesRegion = filterRegion === 'all' || 
                         (LOCATIONS[filterRegion as keyof typeof LOCATIONS]?.includes(m.location)) ||
                         m.location === filterRegion;

    const matchesSearch = m.description?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          MACHINERY_TYPES[m.type as keyof typeof MACHINERY_TYPES].toLowerCase().includes(searchTerm.toLowerCase()) ||
                          m.location.toLowerCase().includes(searchTerm.toLowerCase());
                          
    return matchesType && matchesLoc && matchesRegion && matchesSearch;
  });

  const getETDateString = (gDate: string) => {
    if (!gDate) return '';
    const date = new Date(gDate);
    const [ey, em, ed] = toEthiopian(date.getFullYear(), date.getMonth() + 1, date.getDate());
    const amMonths = ['', 'መስከረም', 'ጥቅምት', 'ህዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሀምሌ', 'ነሐሴ', 'ጳጉሜ'];
    return `${amMonths[em]} ${ed}፣ ${ey} ዓ.ም`;
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="flex flex-col mb-10 gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">የማሽን ኪራይ</h1>
            <p className="text-slate-500 font-medium text-lg">ለእርሻዎ የሚሆኑ ምርጥ ማሽኖችን ይምረጡ</p>
          </div>
          {user.role === 'owner' && (
            <button 
              onClick={() => setIsRegistering(true)}
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-3 active:scale-95"
            >
              <Plus size={20} />
              <span>ማሽን ያስመዝግቡ (Register Machinery)</span>
            </button>
          )}
        </div>

        {/* Region Selection Section */}
        <div className="bg-white p-8 rounded-[3rem] border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">ክልል ይምረጡ (Select Region)</h3>
            {filterRegion !== 'all' && (
              <button 
                onClick={() => { setFilterRegion('all'); setFilterLoc('all'); }}
                className="text-[10px] font-bold text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-xl transition-colors"
                id="reset-region-btn"
              >
                ሁሉንም አሳይ (Show All)
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <button
              onClick={() => {
                setFilterRegion('all');
                setFilterLoc('all');
              }}
              className={`px-4 py-3.5 rounded-2xl font-bold text-xs transition-all border shadow-sm text-center ${
                filterRegion === 'all' 
                ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100 ring-4 ring-blue-50' 
                : 'bg-white text-slate-500 border-slate-100 hover:border-blue-200 hover:bg-slate-50'
              }`}
              id="region-all-btn"
            >
              ሁሉም (All)
            </button>
            {Object.keys(LOCATIONS).map((region) => (
              <button
                key={region}
                onClick={() => {
                  setFilterRegion(region);
                  setFilterLoc('all');
                }}
                className={`px-4 py-3.5 rounded-2xl font-bold text-xs transition-all border shadow-sm text-center truncate ${
                  filterRegion === region 
                  ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-100 ring-4 ring-blue-50' 
                  : 'bg-white text-slate-500 border-slate-100 hover:border-blue-200 hover:bg-slate-50'
                }`}
                title={region}
              >
                {region}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-10">
          {/* Filter Bar */}
          <div className="space-y-4 p-5 md:p-10 bg-white rounded-3xl md:rounded-[3rem] border border-slate-200 shadow-2xl shadow-slate-200/40 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-2 border-b border-slate-50 last:border-0">
                 <label className="sm:w-40 shrink-0 text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">የማሽን አይነት (Type)</label>
                 <select 
                    className="flex-1 px-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-blue-100/50 outline-none transition-all appearance-none cursor-pointer"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <option value="all">ሁሉም ማሽኖች (All Types)</option>
                    {Object.entries(MACHINERY_TYPES).map(([key, val]) => (
                      <option key={key} value={key}>{val}</option>
                    ))}
                  </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-2 border-b border-slate-50 last:border-0">
                 <label className="sm:w-40 shrink-0 text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">ከተማ / መንደር (Locality)</label>
                 <select 
                    disabled={filterRegion === 'all'}
                    className={`flex-1 px-5 py-4 rounded-2xl border font-bold text-slate-700 outline-none transition-all appearance-none cursor-pointer ${
                      filterRegion === 'all' 
                      ? 'bg-slate-100 text-slate-400 border-slate-100' 
                      : 'bg-blue-50/30 border-blue-100 text-blue-900 focus:ring-4 focus:ring-blue-100/50'
                    }`}
                    value={filterLoc}
                    onChange={(e) => setFilterLoc(e.target.value)}
                  >
                    <option value="all">
                      {filterRegion === 'all' ? 'ክልል ይምረጡ' : 'ሁሉም ከተሞች'}
                    </option>
                    {filterRegion !== 'all' && LOCATIONS[filterRegion as keyof typeof LOCATIONS].map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-2 border-b border-slate-50 last:border-0">
                 <label className="sm:w-40 shrink-0 text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">በስም ፈልግ (Search)</label>
                 <div className="flex-1 relative">
                    <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" />
                    <input 
                      type="text"
                      placeholder="ትራክተር፣ ኮምባይነር..."
                      className="w-full pl-14 pr-5 py-4 rounded-2xl border border-slate-100 bg-slate-50/50 font-bold text-slate-700 focus:ring-4 focus:ring-blue-100/50 outline-none transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
        {filtered.map(m => (
          <div key={m.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="h-52 bg-slate-100 relative overflow-hidden">
               <div className="absolute top-4 right-4 bg-white/95 backdrop-blur px-4 py-2 rounded-2xl text-sm font-bold text-blue-600 shadow-md z-10 border border-blue-50">
                 ብር {m.price.toLocaleString()} /ቀን
               </div>
               <img 
                 src={MACHINERY_IMAGES[m.type] || MACHINERY_IMAGES.other} 
                 alt={m.type}
                 referrerPolicy="no-referrer"
                 className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                 onError={(e) => {
                   (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1589923188900-85dae523342b?w=800&q=80';
                 }}
               />
            </div>
            
            <div className="p-8">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-bold text-slate-800 tracking-tight">{MACHINERY_TYPES[m.type as keyof typeof MACHINERY_TYPES]}</h3>
                <div className="flex items-center text-amber-500 bg-amber-50 px-2 py-1 rounded-lg">
                  <Star size={14} fill="currentColor" />
                  <span className="ml-1 text-xs font-bold">{m.rating || 'አዲስ'}</span>
                </div>
              </div>

              <div className="flex items-center text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">
                <MapPin size={14} className="mr-1.5 text-blue-500" />
                <span>{m.location}</span>
              </div>

              <p className="text-slate-500 text-sm mb-8 line-clamp-2 leading-relaxed">
                {m.description || 'ምንም ዝርዝር መግለጫ አልተሰጠም።'}
              </p>

              <button 
                onClick={() => setSelectedMachine(m)}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 group/btn"
              >
                <span>አሁን ይዘዙ (Book Now)</span>
                <ChevronRight size={18} className="transition-transform group-hover/btn:translate-x-1" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
             <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                <Search size={32} />
             </div>
             <h3 className="text-lg font-bold text-slate-800">ምንም ውጤት አልተገኘም</h3>
             <p className="text-slate-500">እባክዎ ፍለጋዎን ይለውጡ</p>
          </div>
        )}
        </div>
      </div>

      {selectedMachine && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[1.5rem] md:rounded-[2rem] max-w-lg w-full p-6 md:p-10 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6 md:mb-8">
               <div>
                  <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">{MACHINERY_TYPES[selectedMachine.type as keyof typeof MACHINERY_TYPES]} ይዘዙ</h2>
                  <p className="text-slate-500 font-medium text-sm">ቦታ፡ {selectedMachine.location}</p>
               </div>
               <div className="text-right">
                  <div className="text-blue-600 font-bold text-lg md:text-xl">ብር {selectedMachine.price.toLocaleString()}</div>
                  <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">በቀን</div>
               </div>
            </div>
            
            <div className="space-y-8">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 ml-1">ቀን ይምረጡ (Select Date)</label>
                
                {/* Booked Dates Summary */}
                {bookings.filter(b => b.machineryId === selectedMachine.id).length > 0 && (
                  <div className="mb-4 bg-red-50 border border-red-100 p-4 rounded-2xl">
                    <div className="flex items-center gap-2 text-red-600 mb-2">
                       <AlertTriangle size={14} />
                       <span className="text-[10px] font-black uppercase tracking-widest">ተይዘዋል (Reserved Dates)</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {bookings
                        .filter(b => b.machineryId === selectedMachine.id)
                        .map(b => (
                          <span key={b.id} className="bg-white border border-red-200 px-2.5 py-1 rounded-lg text-[10px] font-bold text-red-700">
                            {b.date}
                          </span>
                        ))
                      }
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                   <div className="relative">
                      <CalendarIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500" />
                      <input 
                        type="date"
                        required
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className={`w-full pl-12 pr-4 py-4 rounded-2xl border bg-slate-50 focus:ring-2 outline-none font-bold transition-all ${
                          bookings.some(b => b.machineryId === selectedMachine.id && b.date === bookingDate)
                          ? 'border-red-300 ring-4 ring-red-50 text-red-600'
                          : 'border-slate-200 focus:ring-blue-500 text-slate-700'
                        }`}
                        min={new Date().toISOString().split('T')[0]}
                      />
                   </div>
                   {bookingDate && bookings.some(b => b.machineryId === selectedMachine.id && b.date === bookingDate) && (
                     <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest ml-1 animate-pulse">ይህ ቀን ተይዟል (Date not available!)</p>
                   )}
                   {bookingDate && !bookings.some(b => b.machineryId === selectedMachine.id && b.date === bookingDate) && (
                     <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100/50 flex justify-between items-center animate-in fade-in slide-in-from-top-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">በኢትዮጵያ ካላንደር፡</span>
                        <span className="text-blue-600 font-bold text-sm">{getETDateString(bookingDate)}</span>
                     </div>
                   )}
                </div>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex items-start space-x-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                   <Info size={18} />
                </div>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  ትዕዛዝዎ ከተቀበለ በኋላ የክፍያ መመሪያ ይላክልዎታል። ክፍያዎ ከተረጋገጠ በኋላ ማሽኑ ይደርስዎታል። (Payment instructions will follow approval)
                </p>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    setSelectedMachine(null);
                    setBookingDate('');
                  }}
                  className="flex-1 px-6 py-4 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-colors text-sm"
                >
                  ሰርዝ (Cancel)
                </button>
                <button 
                  onClick={() => {
                    const isTaken = bookings.some(b => b.machineryId === selectedMachine.id && b.date === bookingDate);
                    if (bookingDate && !isTaken) {
                      onBook(selectedMachine, bookingDate);
                      setSelectedMachine(null);
                      setBookingDate('');
                    }
                  }}
                  disabled={!bookingDate || bookings.some(b => b.machineryId === selectedMachine.id && b.date === bookingDate)}
                  className="flex-[2] bg-blue-600 text-white px-6 py-4 rounded-2xl font-bold hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-100 text-sm"
                >
                  ትዕዛዝ ይላኩ (Submit)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isRegistering && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] max-w-lg w-full p-10 shadow-2xl animate-in zoom-in-95 duration-200 h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">ማሽን ያስመዝግቡ (Register Machine)</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">የማሽን አይነት</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold text-slate-700 outline-none"
                  value={regData.type}
                  onChange={(e) => setRegData({...regData, type: e.target.value})}
                >
                  {Object.entries(MACHINERY_TYPES).map(([key, val]) => (
                    <option key={key} value={key}>{val}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">ከተማ / መንደር (Location)</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold text-slate-700 outline-none"
                  value={regData.location}
                  onChange={(e) => setRegData({...regData, location: e.target.value})}
                >
                  <option value="">ቦታ ይምረጡ (Select Location)</option>
                  {Object.entries(LOCATIONS).map(([region, cities]) => (
                    <optgroup key={region} label={region}>
                      {cities.map(l => <option key={l} value={l}>{l}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">የቀን ክፍያ (Daily Price - ብር)</label>
                <input 
                  type="number"
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold text-slate-700 outline-none"
                  value={regData.price}
                  onChange={(e) => setRegData({...regData, price: Number(e.target.value)})}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">ዝርዝር መግለጫ (Description)</label>
                <textarea 
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold text-slate-700 outline-none h-32"
                  placeholder="ስለ ማሽኑ ተጨማሪ መረጃ ይጻፉ..."
                  value={regData.description}
                  onChange={(e) => setRegData({...regData, description: e.target.value})}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setIsRegistering(false)}
                  className="flex-1 px-6 py-4 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                >
                  ሰርዝ
                </button>
                <button 
                  onClick={() => {
                    onAddMachinery({
                      ...regData,
                      ownerId: user.id,
                      status: 'available',
                      ownerName: user.name,
                      ownerPhone: user.phone
                    });
                    setIsRegistering(false);
                  }}
                  className="flex-[2] bg-blue-600 text-white px-6 py-4 rounded-2xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-100"
                >
                  መዝግብ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
