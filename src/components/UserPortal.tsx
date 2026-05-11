/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Booking, User, Machinery } from '../types';
import { BOOKING_STATUS, MACHINERY_TYPES, PLATFORM_BANK } from '../constants';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { Upload, CheckCircle2, Star, Clock, CreditCard, ChevronRight, Trash2, Settings, Loader2, AlertCircle, MessageSquare } from 'lucide-react';

interface UserPortalProps {
  user: User;
  bookings: Booking[];
  machinery: Machinery[];
  onDeleteMachinery: (id: string) => void;
  view: 'bookings' | 'machinery';
}

export default function UserPortal({ user, bookings, machinery, onDeleteMachinery, view }: UserPortalProps) {
  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);
  const [reportBookingId, setReportBookingId] = useState<string | null>(null);
  const [reportMessage, setReportMessage] = useState('');
  const [ratingValue, setRatingValue] = useState(0);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const submitReport = async () => {
    if (!reportBookingId || !reportMessage.trim()) return;
    const booking = bookings.find(b => b.id === reportBookingId);
    if (!booking) return;

    setProcessingId(reportBookingId);
    try {
      const targetUserId = user.role === 'farmer' ? booking.ownerId : booking.farmerId;
      await addDoc(collection(db, 'reports'), {
        bookingId: reportBookingId,
        reporterId: user.id,
        reporterName: user.name,
        reporterRole: user.role,
        targetUserId,
        message: reportMessage,
        createdAt: new Date().toISOString(),
        status: 'pending'
      });

      await updateDoc(doc(db, 'bookings', reportBookingId), { hasReport: true });
      
      alert('ሪፖርትዎ ደርሶናል። እናመሰግናለን። (Report submitted successfully.)');
      setReportBookingId(null);
      setReportMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'reports');
    } finally {
      setProcessingId(null);
    }
  };
  const [paymentDetails, setPaymentDetails] = useState({
    bankName: user.bankName || '',
    bankAccount: user.bankAccount || '',
    bankAccountHolder: user.bankAccountHolder || ''
  });

  const getMachine = (id: string) => machinery.find(m => m.id === id);
  const myMachinery = machinery.filter(m => m.ownerId === user.id);

  const updateProfile = async (updates: Partial<User>) => {
    try {
      await updateDoc(doc(db, 'users', user.id), updates);
      alert('መረጃው ተቀይሯል! (Profile Updated)');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.id}`);
    }
  };

  const updateStatus = async (id: string, status: Booking['status']) => {
    if (!id) {
      console.error("Cannot update booking without a valid ID");
      return;
    }
    setProcessingId(id);
    try {
      const updates: any = { status };
      if (status === 'payment_submitted') {
        updates.farmerBankName = paymentDetails.bankName;
        updates.farmerBankAccount = paymentDetails.bankAccount;
        updates.farmerBankAccountHolder = paymentDetails.bankAccountHolder;
      }
      await updateDoc(doc(db, 'bookings', id), updates);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    } finally {
      setProcessingId(null);
    }
  };

  const confirmCompletion = async (id: string) => {
    if (!id) return;
    const field = user.role === 'farmer' ? 'farmerConfirmed' : 'ownerConfirmed';
    try {
      const booking = bookings.find(b => b.id === id);
      const updates: any = { [field]: true };
      
      // If both confirmed, mark as completed
      if (booking && ((user.role === 'farmer' && booking.ownerConfirmed) || (user.role === 'owner' && booking.farmerConfirmed))) {
        updates.status = 'completed';
      }
      
      await updateDoc(doc(db, 'bookings', id), updates);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  const handleRating = async (booking: Booking) => {
    if (!booking.id) return;
    try {
      await updateDoc(doc(db, 'bookings', booking.id), { rating: ratingValue });
      
      // Also update machinery rating
      const machine = getMachine(booking.machineryId);
      if (machine) {
        const newCount = (machine.ratingCount || 0) + 1;
        const newRating = ((machine.rating || 0) * (machine.ratingCount || 0) + ratingValue) / newCount;
        await updateDoc(doc(db, 'machinery', machine.id), {
          rating: Number(newRating.toFixed(1)),
          ratingCount: newCount
        });
      }
      setRatingBookingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'rating');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">
          {view === 'machinery' ? 'የእኔ ማሽኖች (My Machinery)' : 'የእኔ ትዕዛዞች (My Bookings)'}
        </h1>
      </div>

      {view === 'machinery' && user.role === 'owner' && (
        <div className="space-y-10">
          {/* Bank Info Section */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] text-white shadow-xl shadow-blue-100 flex flex-col md:flex-row gap-8 items-center justify-between">
             <div className="space-y-4 w-full">
               <div>
                 <h2 className="text-xl md:text-2xl font-black mb-1">የባንክ ሂሳብ (Bank Account)</h2>
                 <p className="text-blue-100/70 text-[10px] font-bold uppercase tracking-widest">ክፍያዎችን ለመቀበል ሂሳብዎን ያስገቡ</p>
               </div>
               
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                     <div className="space-y-1.5">
                       <label className="text-[10px] font-black uppercase tracking-widest text-blue-200 ml-1">ባንክ ስም (Bank Name)</label>
                       <input 
                         type="text" 
                         defaultValue={user.bankName}
                         onBlur={(e) => updateProfile({ bankName: e.target.value })}
                         placeholder="ለምሳሌ፡ አቢሲኒያ ባንክ"
                         className="w-full bg-blue-700/50 border border-blue-500/50 rounded-xl px-4 py-3 font-bold placeholder:text-blue-300/50 outline-none focus:ring-2 focus:ring-white/20 text-sm"
                       />
                     </div>
                     <div className="space-y-1.5">
                       <label className="text-[10px] font-black uppercase tracking-widest text-blue-200 ml-1">ሂሳብ ቁጥር (Acc. Number)</label>
                       <input 
                         type="text" 
                         defaultValue={user.bankAccount}
                         onBlur={(e) => updateProfile({ bankAccount: e.target.value })}
                         placeholder="ቁጥር ያስገቡ"
                         className="w-full bg-blue-700/50 border border-blue-500/50 rounded-xl px-4 py-3 font-bold placeholder:text-blue-300/50 outline-none focus:ring-2 focus:ring-white/20 text-sm"
                       />
                     </div>
                     <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                       <label className="text-[10px] font-black uppercase tracking-widest text-blue-200 ml-1">የሂሳቡ ስም (Acc. Holder Name)</label>
                       <input 
                         type="text" 
                         defaultValue={user.bankAccountHolder}
                         onBlur={(e) => updateProfile({ bankAccountHolder: e.target.value })}
                         placeholder="የባንክ ሂሳቡ ስም"
                         className="w-full bg-blue-700/50 border border-blue-500/50 rounded-xl px-4 py-3 font-bold placeholder:text-blue-300/50 outline-none focus:ring-2 focus:ring-white/20 text-sm"
                       />
                     </div>
                  </div>
               </div>
             </div>
             <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center text-white shrink-0">
                <CreditCard size={32} />
             </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-2">የእኔ ማሽኖች</h3>
            {myMachinery.length === 0 && (
              <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200">
                 <Settings className="mx-auto text-slate-300 mb-4" size={48} />
                 <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም የተመዘገበ ማሽን የለም</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myMachinery.map((m, idx) => (
                <div key={m.id || `machine-${idx}`} className="bg-white rounded-3xl md:rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden group">
                  <div className="p-6 md:p-8">
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                        <Settings size={22} className="group-hover:rotate-45 transition-transform duration-500" />
                      </div>
                      <button 
                        onClick={() => onDeleteMachinery(m.id)}
                        className="p-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-90"
                        title="መሰረዝ (Delete)"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    
                    <div className="mb-6">
                      <h3 className="text-xl font-black text-slate-800 mb-1">{MACHINERY_TYPES[m.type as keyof typeof MACHINERY_TYPES]}</h3>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{m.location}</p>
                    </div>

                    <div className="flex items-center justify-between py-4 border-t border-slate-50">
                      <div>
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">ዋጋ (Price)</p>
                        <p className="font-black text-blue-600">{m.price} ብር <span className="text-[10px] text-slate-400 font-medium">/ቀን</span></p>
                      </div>
                      <div className="text-right">
                         <div className="flex items-center gap-1 justify-end text-orange-400 mb-1">
                            <Star size={14} fill="currentColor" />
                            <span className="text-xs font-bold">{m.rating || 0}</span>
                         </div>
                         <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{m.ratingCount || 0} ግምገማዎች</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {view === 'bookings' && (
        <div className="space-y-6">
          {bookings.length === 0 && (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200">
               <Clock className="mx-auto text-slate-300 mb-4" size={48} />
               <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም ትዕዛዝ የለም</p>
            </div>
          )}

          {bookings.sort((a,b) => b.createdAt.localeCompare(a.createdAt)).map((b, idx) => {
          const machine = getMachine(b.machineryId);
          const bookingKey = b.id || `booking-${idx}-${b.createdAt}`;
          return (
            <div key={bookingKey} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                      <CreditCard size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{machine ? MACHINERY_TYPES[machine.type] : 'Unknown Machine'}</h3>
                      <p className="text-sm text-gray-500">ቀን፡ {b.date}</p>
                      <div className="mt-1 flex items-center gap-2">
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                           {user.role === 'farmer' ? 'ባለቤት (Owner):' : 'ገበሬ (Farmer):'}
                         </span>
                         <span className="text-xs font-bold text-slate-700">
                           {user.role === 'farmer' ? (b.ownerPhone || 'N/A') : (b.farmerPhone || 'N/A')}
                         </span>
                      </div>
                      {!b.hasReport && b.status !== 'completed' && b.status !== 'cancelled' && (
                        <button 
                          onClick={() => setReportBookingId(b.id)}
                          className="mt-2 text-[10px] font-black text-red-500 uppercase tracking-widest flex items-center gap-1 hover:text-red-600 transition-colors"
                        >
                          <AlertCircle size={10} /> ችግር ሪፖርት አድርግ (Report Issue)
                        </button>
                      )}
                      {b.hasReport && (
                        <span className="mt-2 text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-1">
                          <CheckCircle2 size={10} /> ሪፖርት ተልኳል (Reported)
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className={`px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center space-x-2 ${
                    b.status === 'completed' ? 'bg-green-100 text-green-700' :
                    b.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    <span>{BOOKING_STATUS[b.status]}</span>
                  </div>
                </div>

                {b.status === 'cancelled' && (
                  <div className="bg-red-50 border border-red-100 p-6 rounded-xl mb-6">
                    <div className="flex items-center gap-3 text-red-600 mb-2">
                       <AlertCircle size={20} />
                       <h4 className="font-bold">ትዕዛዙ ተሰርዟል (Booking Cancelled)</h4>
                    </div>
                    <p className="text-sm text-red-800 leading-relaxed mb-4">
                      {b.systemNote || 'ይህ ትዕዛዝ በአስተዳዳሪው ተሰርዟል። (This booking was cancelled by the administrator.)'}
                    </p>
                    <div className="flex items-center gap-2">
                       <div className="h-px bg-red-200 flex-1" />
                       <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">ጠቃሚ ምክር (Tip)</span>
                       <div className="h-px bg-red-200 flex-1" />
                    </div>
                    <p className="text-[11px] text-red-600 font-bold mt-2 text-center">
                       እባክዎን ወደ ዋናው ገጽ በመመለስ ሌላ ማሽን ይፈልጉ። (Please return to the home page to find another machine.)
                    </p>
                  </div>
                )}

                {b.status === 'awaiting_payment' && user.role === 'farmer' && (
                  <div className="bg-slate-50 p-6 rounded-xl mb-6 border border-slate-200 shadow-inner">
                    <h4 className="font-bold text-slate-900 mb-2">ክፍያ ይፈጽሙ (Make Payment)</h4>
                    <p className="text-sm text-slate-500 mb-4">እባክዎን ከታች ባለው የማህበር ኪራይ የባንክ ሂሳብ ክፍያ ፈጽመው ደረሰኝ ያያይዙ፡</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-blue-600 text-white p-6 rounded-2xl border border-blue-500 shadow-lg mb-6">
                      <div><span className="text-blue-200 text-[9px] font-black uppercase tracking-widest">ባንክ (Bank)</span><br/><span className="font-bold text-base">{PLATFORM_BANK.name}</span></div>
                      <div><span className="text-blue-200 text-[9px] font-black uppercase tracking-widest">ቁጥር (Acc. Number)</span><br/><span className="font-black text-base font-mono">{PLATFORM_BANK.account}</span></div>
                      <div><span className="text-blue-200 text-[9px] font-black uppercase tracking-widest">ስም (Holder)</span><br/><span className="font-bold text-base">{PLATFORM_BANK.holder}</span></div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-200">
                      <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">የእርስዎን የባንክ መረጃ ያስገቡ (Your Bank Details)</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <input 
                          type="text" 
                          placeholder="የእርስዎ ባንክ ስም"
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-100"
                          value={paymentDetails.bankName}
                          onChange={e => setPaymentDetails({...paymentDetails, bankName: e.target.value})}
                        />
                        <input 
                          type="text" 
                          placeholder="የእርስዎ ሂሳብ ቁጥር"
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-100"
                          value={paymentDetails.bankAccount}
                          onChange={e => setPaymentDetails({...paymentDetails, bankAccount: e.target.value})}
                        />
                      </div>
                      <input 
                        type="text" 
                        placeholder="የሂሳብ ባለቤት ስም"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-100"
                        value={paymentDetails.bankAccountHolder}
                        onChange={e => setPaymentDetails({...paymentDetails, bankAccountHolder: e.target.value})}
                      />
                    </div>

                    <button 
                      onClick={() => {
                        if (!paymentDetails.bankAccount || !paymentDetails.bankName) {
                          alert('እባክዎ የእርስዎን የባንክ መረጃ ያስገቡ');
                          return;
                        }
                        updateStatus(b.id, 'payment_submitted');
                      }}
                      disabled={processingId === b.id}
                      className="mt-6 w-full bg-blue-600 text-white py-4 rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 active:scale-95 disabled:opacity-50"
                    >
                      {processingId === b.id ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                      <span>ክፍያውን አረጋግጥ (Confirm & Submit Proof)</span>
                    </button>
                  </div>
                )}

                {b.status === 'confirmed' && (
                  <div className="bg-blue-50 p-6 rounded-xl mb-6 border border-blue-100 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-blue-900 uppercase text-xs tracking-widest">ክፍያ ተረጋግጧል!</h4>
                      <p className="text-sm text-blue-800">ማሽኑን ለመጠቀም ዝግጁ ነዎት።</p>
                    </div>
                    <button 
                      onClick={() => updateStatus(b.id, 'in_progress')}
                      disabled={processingId === b.id}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-all shadow-md disabled:opacity-50 flex items-center gap-2"
                    >
                      {processingId === b.id && <Loader2 size={14} className="animate-spin" />}
                      ጀምር (Start)
                    </button>
                  </div>
                )}

                {b.status === 'in_progress' && (
                  <div className="bg-slate-50 p-6 rounded-xl mb-6 border border-slate-200 border-dashed">
                    <h4 className="font-bold text-slate-600 mb-4 uppercase text-xs tracking-widest flex items-center gap-2">
                       <Clock size={16} /> አገልግሎቱ እየተከናወነ ነው...
                    </h4>
                    {user.role === 'farmer' && (
                      <div className="mb-6 p-4 bg-orange-50 rounded-2xl border border-orange-100 italic text-xs text-orange-800 font-medium">
                        ማሳሰቢያ፡ ስራው እንደተጠናቀቀ እባክዎ "ስራው ተጠናቋል" የሚለውን ቁልፍ ይጫኑ። ይህ ለባለቤቱ ክፍያ እንዲፈጸም ያደርጋል።
                      </div>
                    )}
                    <div className="flex gap-4">
                      {user.role === 'farmer' ? (
                        <button 
                          onClick={() => {
                            setProcessingId(b.id);
                            updateDoc(doc(db, 'bookings', b.id), { 
                              status: 'completed',
                              farmerConfirmed: true 
                            }).catch(err => handleFirestoreError(err, OperationType.UPDATE, `bookings/${b.id}`))
                              .finally(() => setProcessingId(null));
                          }}
                          disabled={processingId === b.id}
                          className="flex-1 bg-green-600 text-white py-4 rounded-xl font-black shadow-lg shadow-green-100 flex items-center justify-center space-x-2 hover:bg-green-700 transition-all active:scale-95 animate-pulse disabled:animate-none disabled:opacity-50"
                        >
                          {processingId === b.id ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                          <span>ስራው ተጠናቋል (Task Finished - Release Payment)</span>
                        </button>
                      ) : (
                        <div className="flex-1 bg-white border border-slate-200 text-slate-400 py-4 rounded-xl font-bold flex items-center justify-center space-x-2">
                          <Clock size={18} />
                          <span>ገበሬው ስራውን እስኪጨርስ ይጠብቁ...</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {b.status === 'completed' && (
                  <div className="mt-4 flex flex-col gap-3">
                    {user.role === 'owner' && (
                      <div className="bg-green-50 p-4 rounded-2xl border border-green-100 flex items-center justify-between">
                         <div className="flex items-center gap-3">
                           <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                             <CreditCard size={20} />
                           </div>
                           <div>
                             <p className="text-[10px] font-black text-green-600 uppercase tracking-widest">ክፍያ (Payment)</p>
                             <h5 className="font-bold text-slate-800 italic">ገንዘቡ በተሳካ ሁኔታ ተልኳል</h5>
                           </div>
                         </div>
                         <span className="text-xs font-black text-slate-400">ተከናውኗል</span>
                      </div>
                    )}
                    
                    {user.role === 'farmer' && !b.rating && (
                      <button 
                        onClick={() => setRatingBookingId(b.id)}
                        className="text-orange-600 font-bold flex items-center space-x-1 hover:underline"
                      >
                        <Star size={18} />
                        <span>ደረጃ ይስጡ (Rate Service)</span>
                      </button>
                    )}
                  </div>
                )}

                {b.rating && (
                  <div className="mt-4 flex items-center text-yellow-500 space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} fill={i < b.rating! ? 'currentColor' : 'none'} />
                    ))}
                    <span className="text-gray-400 text-sm ml-2">ደረጃ ተሰጥቷል</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>)}

      {ratingBookingId && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-2xl max-w-sm w-full text-center">
            <h2 className="text-xl font-bold mb-4">ደረጃ ይስጡ</h2>
            <div className="flex justify-center space-x-2 mb-8">
              {[1, 2, 3, 4, 5].map(v => (
                <button key={v} onClick={() => setRatingValue(v)}>
                  <Star size={36} fill={v <= ratingValue ? '#f97316' : 'none'} stroke={v <= ratingValue ? '#f97316' : '#e2e8f0'} />
                </button>
              ))}
            </div>
            <div className="flex space-x-3">
              <button onClick={() => setRatingBookingId(null)} className="flex-1 py-3 border rounded-xl">ሰርዝ</button>
              <button 
                onClick={() => {
                  const b = bookings.find(x => x.id === ratingBookingId);
                  if (b) handleRating(b);
                }}
                className="flex-1 py-3 bg-orange-600 text-white rounded-xl font-bold"
              >
                ላክ
              </button>
            </div>
          </div>
        </div>
      )}

      {reportBookingId && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
           <div className="bg-white p-8 rounded-3xl max-w-md w-full shadow-2xl">
              <div className="flex items-center gap-3 text-red-600 mb-6">
                 <AlertCircle size={32} />
                 <h2 className="text-2xl font-black tracking-tight">ችግር ሪፖርት ያድርጉ</h2>
              </div>
              <p className="text-sm text-slate-500 mb-6 font-medium leading-relaxed">
                ትዕዛዙ ላይ የገጠመዎትን ችግር እዚህ ይግለጹ። አስተዳዳሪዎቻችን ጉዳዩን አይተው እርምጃ ይወስዳሉ።
              </p>
              <textarea 
                className="w-full h-40 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold placeholder:text-slate-300 outline-none focus:ring-2 focus:ring-red-100 transition-all resize-none mb-6"
                placeholder="ችግሩን እዚህ ይግለጹ..."
                value={reportMessage}
                onChange={e => setReportMessage(e.target.value)}
              />
              <div className="flex gap-4">
                 <button 
                   onClick={() => setReportBookingId(null)}
                   className="flex-1 py-4 border border-slate-200 rounded-2xl font-bold text-slate-400 hover:bg-slate-50 transition-all"
                 >
                   ሰርዝ (Cancel)
                 </button>
                 <button 
                   onClick={submitReport}
                   disabled={processingId === reportBookingId || !reportMessage.trim()}
                   className="flex-3 py-4 bg-red-600 text-white rounded-2xl font-black shadow-xl shadow-red-100 hover:bg-red-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                 >
                    {processingId === reportBookingId ? <Loader2 size={18} className="animate-spin" /> : <MessageSquare size={18} />}
                    <span>ሪፖርት ላክ</span>
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
