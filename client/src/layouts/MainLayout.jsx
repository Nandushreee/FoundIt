import { useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export function MainLayout({ children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    async function loadUnread() {
      try {
        const res = await apiRequest('/notifications?unreadOnly=true');
        if (!cancelled) {
          setUnreadCount(res.unreadCount || 0);
        }
      } catch {
        // Ignore transient badge error
      }
    }

    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar unreadCount={unreadCount} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
