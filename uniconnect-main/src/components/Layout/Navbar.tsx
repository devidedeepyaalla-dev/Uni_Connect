import { Home, Users, User, Bell, LogOut, GraduationCap } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type NavbarProps = {
  currentView: 'feed' | 'friends' | 'profile' | 'notifications';
  onViewChange: (view: 'feed' | 'friends' | 'profile' | 'notifications') => void;
  unreadNotifications: number;
};

export default function Navbar({ currentView, onViewChange, unreadNotifications }: NavbarProps) {
  const { signOut, profile } = useAuth();

  const navItems = [
    { id: 'feed' as const, icon: Home, label: 'Feed' },
    { id: 'friends' as const, icon: Users, label: 'Friends' },
    { id: 'notifications' as const, icon: Bell, label: 'Notifications', badge: unreadNotifications },
    { id: 'profile' as const, icon: User, label: 'Profile' },
  ];

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-blue-600 text-white rounded-lg flex items-center justify-center">
              <GraduationCap size={24} />
            </div>
            <span className="text-xl font-bold text-gray-900">UniConnect</span>
          </div>

          <div className="flex items-center space-x-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`relative px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors ${
                  currentView === item.id
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <item.icon size={20} />
                <span className="hidden sm:inline">{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-4">
            <span className="hidden md:inline text-sm text-gray-700">
              {profile?.full_name}
            </span>
            <button
              onClick={signOut}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Sign out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
