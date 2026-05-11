/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  setDoc, 
  doc, 
  getDoc,
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  getDocFromServer
} from 'firebase/firestore';
import { onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { db, auth } from './firebase';
import { toEthiopian } from 'ethiopian-date';
import { User, Machinery, Booking, Role } from './types';
import { ADMIN_EMAIL, MACHINERY_TYPES, ROLES, ADS } from './constants';
import Sidebar from './components/Sidebar';
import Marketplace from './components/Marketplace';
import UserPortal from './components/UserPortal';
import AdminDashboard from './components/AdminDashboard';
import JobPortal from './components/JobPortal';
import WeatherView from './components/WeatherView';
import Login from './components/Login';
import { Loader2, LogOut, Menu, Tractor, Ban } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const userRef = React.useRef<User | null>(null);
  
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('marketplace');
  const [machinery, setMachinery] = useState<Machinery[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [jobApps, setJobApps] = useState<any[]>([]);
  const [hiringJobs, setHiringJobs] = useState<any[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Session Handlers
  const saveSession = (userData: User) => {
    localStorage.setItem('mk_session', JSON.stringify(userData));
    setUser(userData);
  };

  const clearSession = () => {
    localStorage.removeItem('mk_session');
    signOut(auth);
    setUser(null);
    window.location.href = '/'; 
  };

  useEffect(() => {
    // 0. Test Firestore Connection
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, '_internal', 'ping'));
      } catch (error: any) {
        if (error?.message?.includes('offline')) {
          console.error("Firestore is offline. Check authorized domains.");
        }
      }
    };
    testConnection();

    // Timeout to prevent infinite spinner locally
    const timer = setTimeout(() => {
      if (loading) {
        console.warn("Firebase initialization is taking longer than expected...");
      }
    }, 10000);

    const unsubAuth = onAuthStateChanged(auth, async (authUser) => {
      try {
        if (authUser && authUser.email === ADMIN_EMAIL) {
          // ADMIN FLOW (Firebase Auth)
          const userDoc = await getDoc(doc(db, 'users', authUser.uid));
          let userData: User;
          
          if (userDoc.exists()) {
            userData = { id: userDoc.id, ...userDoc.data() } as User;
          } else {
            const userDataToSave = {
              name: authUser.displayName || 'አስተዳዳሪ',
              phone: '',
              role: 'admin' as Role,
              createdAt: new Date().toISOString(),
              isBlocked: 'no' as const
            };
            await setDoc(doc(db, 'users', authUser.uid), userDataToSave);
            userData = { id: authUser.uid, ...userDataToSave } as User;
          }
          saveSession(userData);
          setActiveTab('admin-dashboard');
        } else if (authUser) {
          // If a non-admin Firebase user is signed in, sign them out.
          await signOut(auth);
        }
      } catch (error: any) {
        console.error("Auth Listener Error:", error);
      } finally {
        setLoading(false);
        clearTimeout(timer);
      }
    }, (error) => {
      console.error("onAuthStateChanged Error:", error);
      setInitError("Firebase Auth Error: Access Denied or Connection Failed.");
      setLoading(false);
      clearTimeout(timer);
    });

    return () => {
      unsubAuth();
      clearTimeout(timer);
    };
  }, []);

  // Restore manual session if Firebase isn't handling it
  useEffect(() => {
    const saved = localStorage.getItem('mk_session');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed);
      } catch(e) {
        localStorage.removeItem('mk_session');
      }
    }
  }, []);

  // Real-time User Data Listener
  useEffect(() => {
    if (!user?.id) return;

    const unsubUserDoc = onSnapshot(doc(db, 'users', user.id), (snapshot) => {
      if (snapshot.exists()) {
        const userData = { id: snapshot.id, ...snapshot.data() } as User;
        // Update local state and storage
        setUser(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(userData)) {
            localStorage.setItem('mk_session', JSON.stringify(userData));
            return userData;
          }
          return prev;
        });
      }
    });

    return () => unsubUserDoc();
  }, [user?.id]);

  // Data Listeners
  useEffect(() => {
    if (!user) return;

    const unsubM = onSnapshot(collection(db, 'machinery'), (snapshot) => {
      setMachinery(snapshot.docs.map(d => {
        const data = d.data() as Machinery;
        return { ...data, id: d.id }; // Ensure ID from doc.id wins
      }));
    }, (err) => {
      console.error("Machinery Listener Error:", err);
      setInitError("Machinery Data Error: " + err.message);
    });

    let unsubU = () => {};
    if (user.role === 'admin') {
      unsubU = onSnapshot(collection(db, 'users'), (snapshot) => {
        setUsers(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as User)));
      }, (err) => console.error("Users Listener Error:", err));
      
      onSnapshot(collection(db, 'job_applications'), (snapshot) => {
        setJobApps(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
      }, (err) => console.error("Job Apps Listener Error:", err));
      
      onSnapshot(collection(db, 'hiring_jobs'), (snapshot) => {
        setHiringJobs(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
      }, (err) => console.error("Hiring Jobs Listener Error:", err));

      onSnapshot(collection(db, 'reports'), (snapshot) => {
        setReports(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
      }, (err) => console.error("Reports Listener Error:", err));
    }

    let qB;
    if (user.role === 'admin') {
      qB = collection(db, 'bookings');
    } else if (user.role === 'owner') {
      qB = query(collection(db, 'bookings'), where('ownerId', '==', user.id));
    } else {
      qB = query(collection(db, 'bookings'), where('farmerId', '==', user.id));
    }

    const unsubB = onSnapshot(qB, (snapshot) => {
      setBookings(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Booking)));
    }, (err) => {
      console.error("Bookings Listener Error:", err);
      // Don't setInitError here to prevent blocking the whole app, but log it
    });

    return () => { unsubM(); unsubB(); unsubU(); };
  }, [user]);

  const handleLogin = async (name: string, phone: string, role: Role) => {
    setIsProcessing(true);
    try {
      const uid = `user_${phone.replace(/\D/g, '')}`;
      const userSnap = await getDoc(doc(db, 'users', uid));
      let userData: User;
      
      if (userSnap.exists()) {
        userData = userSnap.data() as User;
      } else {
        const userDataToSave = { 
          name, 
          phone, 
          role, 
          createdAt: new Date().toISOString(),
          isBlocked: 'no' as const
        };
        await setDoc(doc(db, 'users', uid), userDataToSave);
        userData = { id: uid, ...userDataToSave } as User;
      }
      saveSession(userData);
    } catch (e) {
      console.error("Login Error:", e);
      alert("ሲገቡ ስህተት ተፈጥሯል (Login Error). እባክዎ እንደገና ይሞክሩ።");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdminLogin = async () => {
    setIsProcessing(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      // We don't need to setActiveTab here because onAuthStateChanged will handle it
    } catch (e: any) {
      console.error("Admin Login Error:", e);
      if (e.code === 'auth/unauthorized-domain') {
        alert("የስህተት መልእክት (Auth Error): ልክ ያልሆነ ዶሜይን። እባክዎ በFirebase Console ላይ Authorized Domains ውስጥ 'localhost' መኖሩን ያረጋግጡ። (Domain not authorized. Please add 'localhost' to Authorized Domains in Firebase Console).");
      } else {
        alert(`Admin Login Error: ${e.message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading || isProcessing) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 p-10 text-center">
        <Loader2 className="animate-spin text-blue-600 mb-4" size={48} />
        {initError ? (
          <div className="max-w-md">
            <p className="text-red-500 font-bold mb-4">{initError}</p>
            <p className="text-slate-500 text-sm">
              ይህ ስህተት ብዙውን ጊዜ በኔትወርክ ወይም በፋየርቤዝ (Firebase) አለመስተካከል ምክንያት የሚከሰት ነው። 
              ኢንተርኔትዎ መስራቱን እና በFirebase console ላይ <b>localhost</b> የተፈቀደ (Authorized Domain) መሆኑን ያረጋግጡ።
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-xl font-bold"
            >
              እንደገና ይሞክሩ
            </button>
          </div>
        ) : (
          <p className="text-slate-400 font-bold animate-pulse uppercase tracking-widest text-xs">ደቂቃ ይጠብቁ... (Loading...)</p>
        )}
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} onAdminLogin={handleAdminLogin} />;
  }

  if (user.isBlocked && user.isBlocked !== 'no') {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 p-10 text-center">
        <div className="bg-white p-12 rounded-[3rem] border border-red-100 shadow-2xl max-w-lg">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center text-red-600 mx-auto mb-8 animate-pulse">
            <Ban size={48} />
          </div>
          <h1 className="text-4xl font-black text-slate-800 mb-4 tracking-tighter">አካውንትዎ ታግዷል (Account Blocked)</h1>
          <p className="text-slate-500 leading-relaxed mb-10 font-medium">
            አካውንትዎ {user.isBlocked === 'permanent' ? 'በቋሚነት' : 'ለጊዜው'} ታግዷል። እባክዎን ተጨማሪ መረጃ ለማግኘት አስተዳዳሪውን ያነጋግሩ። 
            (Your account has been {user.isBlocked === 'permanent' ? 'permanently' : 'temporarily'} blocked. Please contact support.)
          </p>
          <button 
            onClick={clearSession}
            className="w-full bg-slate-100 text-slate-600 py-4 rounded-2xl font-black shadow-sm flex items-center justify-center gap-3 hover:bg-slate-200 transition-all"
          >
            <LogOut size={20} />
            ውጣ (Logout)
          </button>
        </div>
      </div>
    );
  }

  const [ey, em, ed] = toEthiopian(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const amMonths = ['', 'መስከረም', 'ጥቅምት', 'ህዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሀምሌ', 'ነሐሴ', 'ጳጉሜ'];
  const etDate = `${amMonths[em]} ${ed}፣ ${ey} ዓ.ም`;

  return (
    <div className="flex bg-slate-50 min-h-screen">
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-100 px-4 flex items-center justify-between z-40">
        <h1 className="text-xl font-bold text-blue-600 tracking-tight">ማህበር ኪራይ</h1>
        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 text-slate-500 hover:bg-slate-50 rounded-lg transition-colors"
        >
          <Menu size={24} />
        </button>
      </div>

      <Sidebar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        logout={clearSession} 
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
      
      <main className="flex-1 md:ml-64 p-4 md:p-10 pt-20 md:pt-10">
        <header className="flex flex-col md:flex-row justify-between items-start gap-4 mb-10">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">ሰላም፣ {user.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-slate-500 font-medium text-xs md:text-sm tracking-tight">ዛሬ {new Date().toLocaleDateString('am-ET', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <span className="text-slate-300">|</span>
              <p className="text-blue-600 font-bold text-xs md:text-sm tracking-tight">{etDate}</p>
            </div>
          </div>
          <div className="flex items-center md:items-end gap-3 md:flex-col w-full md:w-auto justify-between md:justify-start">
             <div className="bg-white border border-slate-200 rounded-xl flex items-center gap-2 md:gap-3 py-1.5 md:py-2 px-3 md:px-4 shadow-sm">
                <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-[8px] md:text-[10px]">
                  {user.name[0]}
                </div>
                <span className="font-bold text-[10px] text-slate-600 uppercase tracking-wider">{ROLES[user.role as keyof typeof ROLES]}</span>
             </div>
             <button 
               onClick={clearSession}
               className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-[10px] font-bold uppercase tracking-widest px-2"
             >
               <LogOut size={12} />
               ውጣ
             </button>
          </div>
        </header>

        {activeTab === 'marketplace' && <Marketplace machinery={machinery} bookings={bookings} user={user} onBook={async (m, date) => {
          let ownerData: any = {};
          try {
            const ownerSnap = await getDoc(doc(db, 'users', m.ownerId));
            if (ownerSnap.exists()) ownerData = ownerSnap.data();
          } catch (e) {
            console.error("Error fetching owner data:", e);
          }

          const { id: _, ...bookingData } = { 
            machineryId: m.id, 
            farmerId: user.id, 
            farmerName: user.name,
            farmerPhone: user.phone,
            ownerId: m.ownerId, 
            ownerName: m.ownerName || ownerData.name || 'N/A',
            ownerPhone: m.ownerPhone || ownerData.phone || 'N/A',
            ownerBankName: ownerData.bankName || '',
            ownerBankAccount: ownerData.bankAccount || '',
            ownerBankAccountHolder: ownerData.bankAccountHolder || '',
            price: m.price,
            date, 
            status: 'requested' as const, 
            farmerConfirmed: false, 
            ownerConfirmed: false, 
            createdAt: new Date().toISOString() 
          } as any;
          await addDoc(collection(db, 'bookings'), bookingData);
          setActiveTab('my-bookings');
        }} onAddMachinery={(m) => {
          addDoc(collection(db, 'machinery'), { ...m, rating: 0, ratingCount: 0 });
        }} />}

        {activeTab === 'my-machinery' && user.role === 'owner' && <UserPortal user={user} bookings={bookings} machinery={machinery} view="machinery" onDeleteMachinery={async (id) => {
          if (confirm('እርግጠኛ ነዎት ማሽኑን መሰረዝ ይፈልጋሉ?')) {
            await deleteDoc(doc(db, 'machinery', id));
          }
        }} />}

        {activeTab === 'my-bookings' && <UserPortal user={user} bookings={bookings} machinery={machinery} view="bookings" onDeleteMachinery={async (id) => {
          if (confirm('እርግጠኛ ነዎት ማሽኑን መሰረዝ ይፈልጋሉ?')) {
            await deleteDoc(doc(db, 'machinery', id));
          }
        }} />}
        {activeTab === 'admin-dashboard' && user.role === 'admin' && (
          <AdminDashboard 
            bookings={bookings} 
            machinery={machinery} 
            users={users} 
            jobApps={jobApps}
            hiringJobs={hiringJobs}
            reports={reports}
          />
        )}
        {activeTab === 'jobs' && <JobPortal user={user} hiringJobs={hiringJobs} />}
        {activeTab === 'weather' && <WeatherView />}
        {activeTab === 'about' && (
          <div className="max-w-2xl mx-auto bg-white p-12 rounded-3xl shadow-sm border border-slate-100">
            <h1 className="text-4xl font-bold text-blue-600 mb-6 tracking-tighter">ማህበር ኪራይ</h1>
            <p className="text-slate-600 text-lg leading-relaxed mb-8">
              ማህበር ኪራይ የኢትዮጵያ ገበሬዎች የዘመናዊ እርሻ ማሽኖችን በቀላሉ የሚያገኙበት እና የማሽን ባለቤቶች ደግሞ ማሽኖቻቸውን በማከራየት ገቢ የሚያገኙበት ዲጂታል ገበያ ነው።
            </p>
            <div className="bg-orange-50 p-6 rounded-xl border border-orange-100">
               <h3 className="font-bold text-orange-800 mb-2 uppercase text-[10px] tracking-widest">ማስታወቂያ (Ads)</h3>
               <p className="text-orange-900 text-sm font-medium">{ADS.text}</p>
               <span className="inline-block mt-3 bg-orange-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold shadow-sm">Hotline: 8614</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
