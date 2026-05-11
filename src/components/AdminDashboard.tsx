/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Booking, Machinery, User, JobApplication, HiringJob, Report } from '../types';
import { BOOKING_STATUS, MACHINERY_TYPES } from '../constants';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { doc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { ShieldCheck, CheckCircle2, AlertCircle, TrendingUp, Users, Tractor, CreditCard, Briefcase, UserPlus, Loader2, Trash2, Ban } from 'lucide-react';

interface AdminDashboardProps {
  bookings: Booking[];
  machinery: Machinery[];
  users: User[];
  jobApps?: JobApplication[];
  hiringJobs?: HiringJob[];
  reports?: Report[];
}

export default function AdminDashboard({ bookings, machinery, users, jobApps = [], hiringJobs = [], reports = [] }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<'bookings' | 'job_apps' | 'hiring' | 'users' | 'reports'>('bookings');
  const [processingId, setProcessingId] = React.useState<string | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  
  const updateStatus = async (id: string, status: Booking['status']) => {
    if (!id) return;
    setProcessingId(id);
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    } finally {
      setProcessingId(null);
    }
  };

  const deleteBooking = async (id: string) => {
    if (!id) return;
    if (!confirm('ትዕዛዙን መሰረዝ ይፈልጋሉ? (Delete transaction?)')) return;
    setProcessingId(id);
    try {
      await deleteDoc(doc(db, 'bookings', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bookings/${id}`);
    } finally {
      setProcessingId(null);
    }
  };

  const blockUser = async (userId: string, type: 'no' | 'temporary' | 'permanent') => {
    if (!userId) return;
    setProcessingId(userId);
    try {
      await updateDoc(doc(db, 'users', userId), { isBlocked: type });
      alert(`ተጠቃሚው ${type === 'no' ? 'ተለቋል' : 'ታግዷል'}! (User status updated to ${type})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    } finally {
      setProcessingId(null);
    }
  };

  const resolveReport = async (reportId: string, bookingId: string) => {
    setProcessingId(reportId);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'reports', reportId), { status: 'resolved' });
      batch.update(doc(db, 'bookings', bookingId), { hasReport: false });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
    } finally {
      setProcessingId(null);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!userId) return;
    const user = users.find(u => u.id === userId);
    if (!user) {
      console.error("User not found in local state:", userId);
      return;
    }

    if (!confirm(`ተጠቃሚውን "${user.name}" መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this account?)`)) return;
    
    setProcessingId(userId);
    console.log("Starting delete process for user:", userId, "Role:", user.role);
    
    try {
      const batch = writeBatch(db);

      if (user.role === 'owner') {
        const machineryToDelete = machinery.filter(m => m.ownerId === userId);
        console.log(`Deleting ${machineryToDelete.length} machines`);
        machineryToDelete.forEach(m => {
          batch.delete(doc(db, 'machinery', m.id));
        });

        const ownerBookings = bookings.filter(b => b.ownerId === userId);
        console.log(`Processing ${ownerBookings.length} bookings for owner`);
        ownerBookings.forEach(b => {
          if (b.status !== 'completed' && b.status !== 'cancelled') {
            batch.update(doc(db, 'bookings', b.id), { 
              status: 'cancelled',
              systemNote: 'ይህ ትዕዛዝ የተሰረዘው ባለቤቱ ከመድረክ ስለወጡ ነው። እባክዎን ሌላ ማሽን ይፈልጉ። (This booking was cancelled because the owner left the platform. Please book another machine.)'
            });
          }
        });
      } else if (user.role === 'farmer') {
        const farmerBookings = bookings.filter(b => b.farmerId === userId);
        console.log(`Processing ${farmerBookings.length} bookings for farmer`);
        farmerBookings.forEach(b => {
          if (b.status !== 'completed') {
            batch.delete(doc(db, 'bookings', b.id));
          }
        });
      }

      batch.delete(doc(db, 'users', userId));

      await batch.commit();
      console.log("Successfully deleted user and handled cascades", userId);
      alert("ተጠቃሚው በተሳካ ሁኔታ ተሰርዟል። (User deleted successfully.)");
    } catch (err: any) {
      console.error("Critical Delete Error:", err);
      if (err.message?.includes('permission-denied')) {
        alert("ስህተት፡ ተጠቃሚውን ለመሰረዝ በቂ ፈቃድ የለዎትም። (Error: Insufficient permissions to delete user.)");
      } else {
        handleFirestoreError(err, OperationType.DELETE, `users/${userId} (cascade)`);
      }
    } finally {
      setProcessingId(null);
    }
  };

  const updateOwnerPaid = async (id: string, paid: boolean) => {
    if (!id) return;
    setProcessingId(id);
    try {
      await updateDoc(doc(db, 'bookings', id), { ownerPaid: paid });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    } finally {
      setProcessingId(null);
    }
  };

  const getStats = () => {
    // Helper to get safe numeric price
    const getPrice = (b: Booking) => {
      const p = b.price || (b as any).totalPrice || machinery.find(m => m.id === b.machineryId)?.price || 0;
      if (typeof p === 'number') return p;
      if (typeof p === 'string') {
        const cleaned = p.replace(/[^0-9.]/g, '');
        const val = parseFloat(cleaned);
        return isNaN(val) ? 0 : val;
      }
      return 0;
    };

    // Confirmed revenue = money that has been verified by admin (status confirmed, in_progress, completed)
    // We also include 'awaiting_payment' if the user considers "Approved" as confirmed bookings
    const confirmedRevenue = bookings
      .filter(b => ['confirmed', 'in_progress', 'completed', 'awaiting_payment'].includes(b.status))
      .reduce((acc, b) => acc + getPrice(b), 0);

    // Pending revenue = money submitted by farmer but not yet verified by admin
    const pendingRevenue = bookings
      .filter(b => b.status === 'payment_submitted')
      .reduce((acc, b) => acc + getPrice(b), 0);

    return {
      totalBookings: bookings.length,
      activeMachinery: machinery.length,
      pendingPayments: bookings.filter(b => b.status === 'payment_submitted').length,
      awaitingPayments: bookings.filter(b => b.status === 'awaiting_payment').length,
      confirmedRevenue,
      pendingRevenue
    };
  };

  const stats = getStats();

  const handlePrint = () => {
    window.print();
  };

  const filteredBookings = bookings.filter(b => {
    const term = searchTerm.toLowerCase();
    const machine = machinery.find(m => m.id === b.machineryId);
    const machineName = machine ? MACHINERY_TYPES[machine.type as keyof typeof MACHINERY_TYPES] : '';
    
    return (b.farmerName || '').toLowerCase().includes(term) || 
           (b.ownerName || '').toLowerCase().includes(term) || 
           (b.farmerPhone || '').includes(term) ||
           (b.ownerPhone || '').includes(term) ||
           machineName.toLowerCase().includes(term);
  });

  const filteredUsers = users.filter(u => {
    const term = searchTerm.toLowerCase();
    return u.name.toLowerCase().includes(term) || u.phone.includes(term) || u.role.includes(term);
  });

  return (
    <div className="max-w-6xl mx-auto print:max-w-none print:p-0">
      <div className="flex items-center justify-between mb-10 print:hidden">
        <div className="flex items-center space-x-3">
          <ShieldCheck className="text-orange-600 shrink-0" size={32} />
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800">አስተዳዳሪ ዳሽቦርድ (Admin Dashboard)</h1>
        </div>
        <button 
          onClick={handlePrint}
          className="bg-white border border-slate-200 px-6 py-3 rounded-xl font-bold text-slate-600 flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
        >
          <CreditCard size={18} />
          <span>ሪፖርት አውርድ (Download Report)</span>
        </button>
      </div>

      <div className="hidden print:block mb-10">
        <h1 className="text-3xl font-bold mb-2">MA.KI - የማሽን ኪራይ አስተዳዳሪ ሪፖርት</h1>
        <p className="text-slate-500">ቀን፡ {new Date().toLocaleDateString()}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-400 text-[10px] font-bold mb-1 uppercase tracking-widest text-slate-400">ጠቅላላ ትዕዛዞች</div>
          <div className="text-3xl font-bold flex items-baseline text-slate-800">
            {stats.totalBookings}
            <TrendingUp size={16} className="ml-2 text-green-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-400 text-[10px] font-bold mb-1 uppercase tracking-widest text-slate-400">ለኪራይ የቀረቡ</div>
          <div className="text-3xl font-bold flex items-baseline text-slate-800">
            {stats.activeMachinery}
            <Tractor size={16} className="ml-2 text-blue-500" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="text-slate-400 text-[10px] font-bold mb-1 uppercase tracking-widest text-amber-600">ያልተረጋገጡ ክፍያዎች (Pending Verification)</div>
          <div className="text-3xl font-bold flex items-baseline text-slate-800">
            {stats.pendingRevenue.toLocaleString()}
            <span className="text-xs ml-1 text-slate-400">ብር</span>
          </div>
          <div className="text-[10px] text-amber-600 font-bold mt-1 tracking-tight italic">
            {stats.pendingPayments} ክፍያዎች ማረጋገጫ ይጠብቃሉ
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-green-500">
          <div className="text-slate-400 text-[10px] font-bold mb-1 uppercase tracking-widest text-green-600">የጸደቀ ጠቅላላ ገቢ (Approved/Confirmed)</div>
          <div className="text-3xl font-bold text-slate-800">
            {stats.confirmedRevenue.toLocaleString()}
            <span className="text-xs ml-1 text-slate-400">ብር</span>
          </div>
          <div className="mt-1 text-[10px] flex items-center gap-2">
            <span className="text-blue-600 font-bold">የጸደቁ (Approved): {stats.awaitingPayments}</span>
            <span className="text-slate-300">|</span>
            <span className="text-green-600 font-bold">የተረጋገጡ (Paid): {stats.totalBookings - stats.pendingPayments - stats.awaitingPayments - bookings.filter(b => b.status === 'requested').length}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 flex flex-col md:flex-row md:items-center bg-slate-50 print:hidden">
          <div className="flex overflow-x-auto flex-1">
            <button 
              onClick={() => setActiveTab('bookings')}
              className={`px-6 py-4 font-bold text-xs uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === 'bookings' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              ትዕዛዞች (Transactions)
            </button>
            <button 
              onClick={() => setActiveTab('job_apps')}
              className={`px-6 py-4 font-bold text-xs uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === 'job_apps' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              ስራ ፈላጊዎች ({jobApps.length})
            </button>
            <button 
              onClick={() => setActiveTab('hiring')}
              className={`px-6 py-4 font-bold text-xs uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === 'hiring' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              የቅጥር ጥያቄዎች ({hiringJobs.length})
            </button>
            <button 
              onClick={() => setActiveTab('users')}
              className={`px-6 py-4 font-bold text-xs uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === 'users' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              ተጠቃሚዎች ({users.length})
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              className={`px-6 py-4 font-bold text-xs uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${activeTab === 'reports' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              ሪፖርቶች ({reports.filter(r => r.status === 'pending').length})
            </button>
          </div>
          
          <div className="px-4 py-2 bg-white border-l border-slate-200">
            <div className="relative">
              <CreditCard size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
              <input 
                type="text" 
                placeholder="ፈልግ (Search...)"
                className="pl-9 pr-4 py-2 rounded-lg border border-slate-100 bg-slate-50 text-xs font-bold outline-none focus:ring-2 focus:ring-orange-100 w-full md:w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
        
        {activeTab === 'bookings' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase tracking-widest border-b border-slate-200">
                  <th className="px-8 py-4">የማሽኑ አይነት</th>
                  <th className="px-8 py-4">ገበሬ (Farmer)</th>
                  <th className="px-8 py-4">ባለቤት (Owner)</th>
                  <th className="px-8 py-4">ቀን</th>
                  <th className="px-8 py-4 print:hidden">አገልግሎት ማረጋገጫ</th>
                  <th className="px-8 py-4">ሁኔታ (Status)</th>
                  <th className="px-8 py-4 print:hidden">ተግባር (Action)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...filteredBookings].sort((a,b) => (b.createdAt || '').localeCompare(a.createdAt || '')).map((b) => {
                  const m = machinery.find(x => x.id === b.machineryId);
                  const owner = users.find(u => u.id === b.ownerId);
                  const farmer = users.find(u => u.id === b.farmerId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-5 font-bold text-slate-700">{m ? MACHINERY_TYPES[m.type] : 'N/A'}</td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col group/farmer relative">
                          <button 
                            onClick={() => deleteBooking(b.id)}
                            disabled={processingId === b.id}
                            className="absolute -left-6 top-1 text-slate-100 hover:text-red-500 transition-all p-1"
                            title="ትዕዛዝ ሰርዝ"
                          >
                            {processingId === b.id ? <Loader2 size={12} className="animate-spin text-slate-400" /> : <Trash2 size={12} />}
                          </button>
                          <span className="font-bold text-slate-700">{b.farmerName || farmer?.name || 'N/A'}</span>
                          <span className="font-mono text-[10px] text-slate-400">{b.farmerPhone || farmer?.phone || 'N/A'}</span>
                          {b.farmerBankAccount && (
                            <div className="mt-2 text-[9px] bg-slate-100 p-1.5 rounded-lg border border-slate-200">
                               <p className="font-black text-slate-500 uppercase tracking-tighter">የገበሬው ባንክ፡</p>
                               <p className="font-bold text-slate-700">{b.farmerBankName}</p>
                               <p className="font-black text-blue-600 font-mono italic">{b.farmerBankAccount}</p>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-700">{b.ownerName || owner?.name || 'N/A'}</span>
                          <span className="font-mono text-[10px] text-slate-400">{b.ownerPhone || owner?.phone || 'N/A'}</span>
                          {b.hasReport && (
                            <span className="mt-1 flex items-center gap-1 text-red-500 text-[10px] font-bold bg-red-50 px-2 py-0.5 rounded border border-red-100 w-fit">
                              <AlertCircle size={10} /> ሪፖርት ተደርጓል (Reported)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-5 font-mono text-xs text-slate-500">{b.date}</td>
                      <td className="px-8 py-5 print:hidden">
                         {b.farmerConfirmed || b.status === 'completed' ? (
                           <span className="flex items-center gap-1 text-green-600 text-xs font-bold bg-green-50 px-2.5 py-1 rounded-lg border border-green-100">
                             <CheckCircle2 size={12} /> ተረጋግጧል
                           </span>
                         ) : (
                           <span className="text-slate-300 text-xs font-bold italic">አልተረጋገጠም</span>
                         )}
                      </td>
                      <td className="px-8 py-5">
                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-tight ${
                          b.status === 'completed' ? 'bg-green-100 text-green-700' :
                          b.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                          b.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {BOOKING_STATUS[b.status]}
                        </span>
                      </td>
                      <td className="px-8 py-5 print:hidden">
                        <div className="flex flex-col gap-2 items-start relative group/action w-full">
                          <div className="flex items-center justify-between w-full mb-2">
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ተግባር (Action)</span>
                             <button 
                                onClick={() => deleteBooking(b.id)}
                                disabled={processingId === b.id}
                                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                title="ትዕዛዝ ሰርዝ (Delete Transaction)"
                             >
                                {processingId === b.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                             </button>
                          </div>

                          {b.status === 'requested' && (
                            <button 
                              onClick={() => updateStatus(b.id, 'awaiting_payment')}
                              disabled={processingId === b.id}
                              className={`bg-orange-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-orange-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2`}
                            >
                              {processingId === b.id && <Loader2 size={12} className="animate-spin" />}
                              አፅድቅ (Approve & Request Payment)
                            </button>
                          )}
                          {b.status === 'payment_submitted' && (
                            <button 
                              onClick={() => updateStatus(b.id, 'confirmed')}
                              disabled={processingId === b.id}
                              className={`bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2`}
                            >
                              {processingId === b.id && <Loader2 size={12} className="animate-spin" />}
                              ክፍያ አረጋግጥ (Confirm Payment)
                            </button>
                          )}
                          
                          {b.status === 'confirmed' && (
                            <span className="text-blue-600 text-xs font-bold italic">ስራው እንዲጀመር ይጠበቃል</span>
                          )}
                          {b.status === 'in_progress' && (
                            <span className="text-orange-600 text-xs font-bold italic">በስራ ላይ (In Progress)</span>
                          )}
                          {b.status === 'completed' && (
                            <div className="flex flex-col gap-1">
                              <span className="text-green-600 font-bold text-xs">ተጠናቋል (Completed)</span>
                              <span className="text-[9px] text-slate-400">ገንዘቡ ለባለቤቱ ተልኳል</span>
                            </div>
                          )}
                          
                          {(b.status === 'completed' || b.status === 'in_progress' || b.status === 'confirmed') && (
                            <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100 w-full">
                               <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1">የባለቤት ባንክ ሂሳብ</p>
                               <p className="text-[10px] font-bold text-slate-700">{owner?.bankName || b.ownerBankName || 'አልተመዘገበም'}</p>
                               <p className="text-[11px] font-black text-slate-900 font-mono italic">{owner?.bankAccount || b.ownerBankAccount || '----'}</p>
                               <p className="text-[9px] font-bold text-slate-500 mt-1">ስም፡ {owner?.bankAccountHolder || b.ownerBankAccountHolder || 'N/A'}</p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'job_apps' && (
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {jobApps.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም ማመልከቻ የለም</div>
              )}
              {jobApps.map((app, idx) => (
                <div key={app.id || `app-${idx}`} className="bg-slate-50 border border-slate-100 p-6 rounded-2xl">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">
                        {app.name[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800">{app.name}</h4>
                        <p className="font-mono text-xs text-slate-500">{app.phone}</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{app.location}</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-2">ልምድ (Experience)</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{app.experience}</p>
                  </div>
                  <div className="mt-4 text-[10px] text-slate-400 text-right">ማመልከቻ ቀን፡ {new Date(app.createdAt).toLocaleDateString()}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'hiring' && (
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hiringJobs.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም የቅጥር ጥያቄ የለም</div>
              )}
              {hiringJobs.map((job, idx) => (
                <div key={job.id || `job-${idx}`} className="bg-slate-50 border border-slate-100 p-6 rounded-2xl">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                        <Tractor size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800">{MACHINERY_TYPES[job.machineryType as keyof typeof MACHINERY_TYPES]} ፈላጊ</h4>
                        <p className="text-[10px] font-bold text-slate-400">ከ {job.farmerName}</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{job.location}</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-2">መስፈርት (Requirements)</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{job.description}</p>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    <span className="font-mono text-xs text-slate-500">{job.farmerPhone}</span>
                    <span className="text-[10px] text-slate-400">የተለጠፈበት ቀን፡ {new Date(job.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[11px] font-bold uppercase tracking-widest border-b border-slate-200">
                  <th className="px-8 py-4">ስም (Name)</th>
                  <th className="px-8 py-4">ስልክ (Phone)</th>
                  <th className="px-8 py-4">ሚና (Role)</th>
                  <th className="px-8 py-4">ባንክ መረጃ</th>
                  <th className="px-8 py-4">ተመዘገበ</th>
                  <th className="px-8 py-4 text-right">ተግባር (Action)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs">
                          {u.name[0]}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-700">{u.name}</span>
                          {u.isBlocked && u.isBlocked !== 'no' && (
                            <span className="text-[9px] font-black uppercase text-red-500 flex items-center gap-1">
                              <Ban size={10} /> {u.isBlocked === 'permanent' ? 'ቋሚ እገዳ' : 'ጊዜያዊ እገዳ'}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 font-mono text-xs text-slate-500">{u.phone}</td>
                    <td className="px-8 py-5">
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                        u.role === 'admin' ? 'bg-orange-100 text-orange-700' :
                        u.role === 'owner' ? 'bg-blue-100 text-blue-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      {u.bankAccount ? (
                        <div className="text-[10px]">
                          <p className="font-bold text-slate-600">{u.bankName}</p>
                          <p className="font-mono text-blue-600 italic">{u.bankAccount}</p>
                        </div>
                      ) : (
                        <span className="text-slate-300 italic text-[10px]">አልተመዘገበም</span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-[10px] text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {u.role !== 'admin' && (
                          <>
                            <div className="relative group/block flex items-center">
                               <button 
                                 disabled={processingId === u.id}
                                 className={`p-2 rounded-lg transition-colors ${u.isBlocked && u.isBlocked !== 'no' ? 'text-red-500 bg-red-50' : 'text-slate-300 hover:text-orange-500 hover:bg-orange-50'}`}
                                 title="Block/Unblock User"
                               >
                                 {processingId === u.id ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />}
                               </button>
                               <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-2 hidden group-hover/block:block min-w-[150px]">
                                 <button onClick={() => blockUser(u.id, 'no')} className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-50 text-slate-700">መቆለፊያ ልቀቅ (Unblock)</button>
                                 <button onClick={() => blockUser(u.id, 'temporary')} className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-50 text-orange-600 border-t border-slate-100">ጊዜያዊ እገዳ (Temp Block)</button>
                                 <button onClick={() => blockUser(u.id, 'permanent')} className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-50 text-red-600 border-t border-slate-100">ቋሚ እገዳ (Perm Block)</button>
                               </div>
                            </div>
                            <button 
                              onClick={() => deleteUser(u.id)}
                              disabled={processingId === u.id}
                              className="text-slate-300 hover:text-red-500 transition-colors p-2 disabled:opacity-30"
                              title="Delete User Account"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {activeTab === 'reports' && (
          <div className="p-8">
             <div className="space-y-6">
               {reports.length === 0 && (
                 <div className="py-12 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest">ምንም ሪፖርት የለም</div>
               )}
               {reports.sort((a,b) => b.createdAt.localeCompare(a.createdAt)).map((report) => (
                 <div key={report.id} className={`p-6 rounded-2xl border ${report.status === 'resolved' ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-red-50 border-red-100'}`}>
                    <div className="flex justify-between items-start mb-4">
                       <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl ${report.status === 'resolved' ? 'bg-slate-200 text-slate-500' : 'bg-red-100 text-red-600'}`}>
                             <AlertCircle size={20} />
                          </div>
                          <div>
                             <h4 className="font-bold text-slate-800">ሪፖርት ከ: {report.reporterName} ({report.reporterRole})</h4>
                             <p className="text-[10px] font-bold text-slate-400">ትዕዛዝ ቁጥር፡ {report.bookingId}</p>
                          </div>
                       </div>
                       {report.status === 'pending' ? (
                         <button 
                           onClick={() => resolveReport(report.id, report.bookingId)}
                           disabled={processingId === report.id}
                           className="bg-white border border-red-200 text-red-600 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-50 transition-all flex items-center gap-2 shadow-sm"
                         >
                            {processingId === report.id && <Loader2 size={12} className="animate-spin" />}
                            እንደተፈታ ቁጠር (Mark Resolved)
                         </button>
                       ) : (
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ተፈቷል (Resolved)</span>
                       )}
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200/50">
                       <p className="text-sm text-slate-700 leading-relaxed">{report.message}</p>
                    </div>
                    <p className="mt-4 text-right text-[10px] text-slate-400">ቀን፡ {new Date(report.createdAt).toLocaleString()}</p>
                 </div>
               ))}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
