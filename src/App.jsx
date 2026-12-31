import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  Users, 
  MessageSquare,
  Star,
  MessageCircle,
  Menu,
  X,
  Sun,
  Moon,
  Compass,
  Map,
  Hotel,
  Bell
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import Destinations from './pages/Destinations';
import TravelPosts from './pages/TravelPosts';
import UsersPage from './pages/Users';
import Reviews from './pages/Reviews';
import Comments from './pages/Comments';
import Tours from './pages/Tours';
import MapView from './pages/MapView';
import Accommodations from './pages/Accommodations';
import Notifications from './pages/Notifications';

const SidebarItem = ({ icon: Icon, label, to, active }) => (
  <Link 
    to={to} 
    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-primary text-white shadow-lg shadow-primary/20' 
        : 'text-slate-400 hover:bg-white/5 hover:text-white'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </Link>
);

function App() {
  const [isSidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);
  const location = useLocation();
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });

  // Close sidebar on path changes on mobile
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Adjust sidebar state when window is resized
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <div className="flex min-h-screen bg-dark text-slate-200 overflow-hidden">
      {/* Sidebar Backdrop on Mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-dark-lighter border-r border-white/5 transform transition-transform duration-300 lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-10 px-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
                <MapPin className="text-white" size={24} />
              </div>
              <h1 className="text-xl font-outfit font-bold tracking-tight">TN Admin</h1>
            </div>
            
            {/* Close button on mobile */}
            <button 
              onClick={() => setSidebarOpen(false)}
              className="p-2 hover:bg-white/5 rounded-lg lg:hidden text-slate-400 hover:text-white"
              title="Đóng menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto">
            <SidebarItem icon={LayoutDashboard} label="Tổng quan" to="/" active={location.pathname === '/'} />
            <SidebarItem icon={MapPin} label="Điểm đến" to="/destinations" active={location.pathname === '/destinations'} />
            <SidebarItem icon={Hotel} label="Nơi nghỉ ngơi" to="/accommodations" active={location.pathname === '/accommodations'} />
            <SidebarItem icon={Compass} label="Tuyến du lịch" to="/tours" active={location.pathname === '/tours'} />
            <SidebarItem icon={MessageSquare} label="Bài đăng" to="/posts" active={location.pathname === '/posts'} />
            <SidebarItem icon={Users} label="Người dùng" to="/users" active={location.pathname === '/users'} />
            <SidebarItem icon={Star} label="Đánh giá" to="/reviews" active={location.pathname === '/reviews'} />
            <SidebarItem icon={MessageCircle} label="Bình luận" to="/comments" active={location.pathname === '/comments'} />
            <SidebarItem icon={Bell} label="Thông báo" to="/notifications" active={location.pathname === '/notifications'} />
            <SidebarItem icon={Map} label="Bản đồ" to="/map" active={location.pathname === '/map'} />
          </nav>

          <div className="mt-auto pt-6 border-t border-white/5 space-y-2">
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-20 flex items-center justify-between px-4 sm:px-8 bg-dark/50 backdrop-blur-md border-b border-white/5 sticky top-0 z-30">
          <button 
            id="hamburger-btn"
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg lg:hidden text-slate-400 hover:text-white"
          >
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-6">
            <button
              onClick={() => setIsDark(!isDark)}
              className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 hover:text-white transition-all text-sm font-medium"
              title={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            >
              {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-primary" />}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
            
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold">Quản trị viên</p>
                <p className="text-xs text-slate-500">admin@thainguyen.vn</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-secondary p-[2px]">
                <div className="w-full h-full rounded-full bg-dark flex items-center justify-center overflow-hidden">
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="avatar" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/destinations" element={<Destinations />} />
            <Route path="/accommodations" element={<Accommodations />} />
            <Route path="/tours" element={<Tours />} />
            <Route path="/posts" element={<TravelPosts />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/comments" element={<Comments />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/map" element={<MapView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
