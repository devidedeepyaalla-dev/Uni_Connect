import { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import AuthPage from './components/Auth/AuthPage';
import Navbar from './components/Layout/Navbar';
import Feed from './components/Feed/Feed';
import Friends from './components/Friends/Friends';
import Profile from './components/Profile/Profile';
import Notifications from './components/Notifications/Notifications';
import { supabase } from './lib/supabase';

function App() {
  const { user, loading } = useAuth();
  const [currentView, setCurrentView] = useState<'feed' | 'friends' | 'profile' | 'notifications'>('feed');
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (user) {
      loadUnreadNotifications();
      const subscription = supabase
        .channel('notifications')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            loadUnreadNotifications();
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [user]);

  const loadUnreadNotifications = async () => {
    if (!user) return;

    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('read', false);

    setUnreadNotifications(count || 0);
  };

  const handleViewChange = (view: 'feed' | 'friends' | 'profile' | 'notifications') => {
    setCurrentView(view);
    if (view === 'notifications') {
      setUnreadNotifications(0);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      <Navbar
        currentView={currentView}
        onViewChange={handleViewChange}
        unreadNotifications={unreadNotifications}
      />
      <div className="py-8 px-4">
        {currentView === 'feed' && <Feed />}
        {currentView === 'friends' && <Friends />}
        {currentView === 'profile' && <Profile />}
        {currentView === 'notifications' && <Notifications />}
      </div>
    </div>
  );
}

export default App;
