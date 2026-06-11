import { 
  Users, 
  MapPin, 
  MessageSquare, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';

const data = [
  { name: 'T2', views: 400, posts: 240 },
  { name: 'T3', views: 300, posts: 139 },
  { name: 'T4', views: 200, posts: 980 },
  { name: 'T5', views: 278, posts: 390 },
  { name: 'T6', views: 189, posts: 480 },
  { name: 'T7', views: 239, posts: 380 },
  { name: 'CN', views: 349, posts: 430 },
];

const StatCard = ({ icon: Icon, label, value, trend, trendValue, color }) => (
  <div className="glass-card p-6 flex flex-col gap-4">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-opacity-100`}>
        <Icon size={24} className={color.replace('bg-', 'text-')} />
      </div>
      <div className={`flex items-center gap-1 text-sm font-medium ${trend === 'up' ? 'text-secondary' : 'text-red-400'}`}>
        {trendValue}
        {trend === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
      </div>
    </div>
    <div>
      <p className="text-slate-400 text-sm">{label}</p>
      <h3 className="text-2xl font-bold mt-1">{value}</h3>
    </div>
  </div>
);

const RecentActivity = ({ activities }) => (
  <div className="glass-panel p-6">
    <div className="flex items-center justify-between mb-6">
      <h3 className="text-lg font-bold">Hoạt động gần đây</h3>
      <button className="text-sm text-primary hover:underline">Xem tất cả</button>
    </div>
    <div className="space-y-6">
      {activities && activities.length > 0 ? activities.map((post) => (
        <div key={post.id} className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center shrink-0">
            <Clock size={18} className="text-slate-400" />
          </div>
          <div>
            <p className="text-sm">
              <span className="font-semibold text-white">{post.userName || 'Người dùng'}</span> đã thêm một bài đăng mới tại 
              <span className="font-semibold text-primary"> {post.location || 'Thái Nguyên'}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString('vi-VN') : 'Mới đây'}
            </p>
          </div>
        </div>
      )) : (
        <p className="text-slate-500 text-sm">Chưa có hoạt động nào.</p>
      )}
    </div>
  </div>
);

function Dashboard() {
  const [stats, setStats] = useState({
    destinations: 0,
    users: 0,
    posts: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const destSnap = await getDocs(collection(db, "destinations"));
        const usersSnap = await getDocs(collection(db, "users"));
        const postsSnap = await getDocs(collection(db, "travel_posts"));

        setStats({
          destinations: destSnap.size,
          users: usersSnap.size,
          posts: postsSnap.size
        });
      } catch (error) {
        console.error("Lỗi khi lấy dữ liệu thống kê:", error);
      }

      try {
        // Fetch recent posts
        const recentQ = query(collection(db, "travel_posts"), orderBy("createdAt", "desc"), limit(4));
        const recentSnap = await getDocs(recentQ);
        const activities = recentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRecentActivities(activities);
      } catch (error) {
        console.error("Lỗi khi lấy hoạt động gần đây:", error);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-bold text-white">Chào buổi chiều, Admin 👋</h2>
        <p className="text-slate-400">Dưới đây là những gì đang diễn ra với ứng dụng của bạn.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={MapPin} 
          label="Tổng điểm đến" 
          value={stats.destinations} 
          trend="up" 
          trendValue="+12%" 
          color="bg-primary" 
        />
        <StatCard 
          icon={Users} 
          label="Tổng người dùng" 
          value={stats.users} 
          trend="up" 
          trendValue="+18%" 
          color="bg-secondary" 
        />
        <StatCard 
          icon={MessageSquare} 
          label="Tổng bài đăng" 
          value={stats.posts} 
          trend="up" 
          trendValue="+5%" 
          color="bg-accent" 
        />
        <StatCard 
          icon={TrendingUp} 
          label="Lượt tương tác" 
          value="8.4K" 
          trend="up" 
          trendValue="+24%" 
          color="bg-purple-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 glass-panel p-6">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold">Thống kê truy cập</h3>
            <select className="bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-sm outline-none">
              <option>7 ngày qua</option>
              <option>30 ngày qua</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12}}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12}}
                />
                <Tooltip 
                  contentStyle={{backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                  itemStyle={{color: '#fff'}}
                />
                <Area 
                  type="monotone" 
                  dataKey="views" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorViews)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activity */}
        <RecentActivity activities={recentActivities} />
      </div>
    </div>
  );
}

export default Dashboard;
