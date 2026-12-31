import { 
  Users, 
  MapPin, 
  MessageSquare, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  X,
  User,
  Calendar,
  Tag,
  Trash2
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
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { collection, getDocs, query, orderBy, limit, deleteDoc, doc, collectionGroup } from 'firebase/firestore';

const StatCard = ({ icon: Icon, label, value, trend, trendValue, color, to }) => {
  const navigate = useNavigate();
  return (
    <div
      className={`glass-card p-6 flex flex-col gap-4 ${to ? 'cursor-pointer hover:scale-[1.02] transition-transform' : ''}`}
      onClick={() => to && navigate(to)}
    >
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
};

// Modal chi tiết bài đăng
const PostDetailModal = ({ post, onClose, onDelete }) => {
  if (!post) return null;

  const handleDelete = async () => {
    if (window.confirm('Xác nhận xóa bài đăng này?')) {
      try {
        await deleteDoc(doc(db, 'posts', post.id));
        onDelete(post.id);
        onClose();
      } catch (error) {
        console.error('Lỗi khi xóa:', error);
        alert('Xóa bài đăng thất bại. Vui lòng thử lại!');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-panel w-full max-w-lg relative z-10 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h3 className="text-lg font-bold">Chi tiết bài đăng</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg">
            <X size={20} />
          </button>
        </div>

        {/* Ảnh */}
        {post.imageUrls?.[0] && (
          <div className="h-52 overflow-hidden">
            <img src={post.imageUrls[0]} alt="post" className="w-full h-full object-cover" />
          </div>
        )}

        {/* Nội dung */}
        <div className="p-5 space-y-4">
          {/* Tác giả */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center border border-white/10">
              <User size={16} className="text-primary" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">{post.userName || 'Người dùng'}</p>
              <p className="text-xs text-slate-500">{post.userEmail || ''}</p>
            </div>
          </div>

          {/* Tiêu đề */}
          {post.title && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Tiêu đề</p>
              <p className="font-bold text-white">{post.title}</p>
            </div>
          )}

          {/* Nội dung */}
          {post.content && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Nội dung</p>
              <p className="text-sm text-slate-300 leading-relaxed">{post.content}</p>
            </div>
          )}

          {/* Thông tin phụ */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/5">
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <MapPin size={14} className="text-primary" />
              <span>{post.location || 'Không rõ'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Tag size={14} className="text-secondary" />
              <span>{post.category || 'Phổ biến'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400 text-sm col-span-2">
              <Calendar size={14} />
              <span>
                {post.createdAt?.toDate
                  ? post.createdAt.toDate().toLocaleString('vi-VN')
                  : 'Mới đây'}
              </span>
            </div>
          </div>

          {/* Nút xóa */}
          <div className="pt-2">
            <button
              onClick={handleDelete}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors font-medium text-sm"
            >
              <Trash2 size={16} />
              Xóa bài đăng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const RecentActivity = ({ activities, onDeletePost }) => {
  const [selectedPost, setSelectedPost] = useState(null);
  const navigate = useNavigate();

  return (
    <div className="glass-panel p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold">Hoạt động gần đây</h3>
        <button onClick={() => navigate('/posts')} className="text-sm text-primary hover:underline">Xem tất cả</button>
      </div>
      <div className="space-y-4">
        {activities && activities.length > 0 ? activities.map((post) => (
          <div
            key={post.id}
            className="flex gap-4 cursor-pointer hover:bg-white/5 rounded-xl p-2 -mx-2 transition-colors"
            onClick={() => setSelectedPost(post)}
          >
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

      {/* Modal chi tiết */}
      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onDelete={(id) => { onDeletePost(id); setSelectedPost(null); }}
        />
      )}
    </div>
  );
};

function Dashboard() {
  const [stats, setStats] = useState({
    destinations: 0,
    users: 0,
    posts: 0,
    interactions: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const destSnap = await getDocs(collection(db, "destinations"));
        const usersSnap = await getDocs(collection(db, "users"));
        const postsSnap = await getDocs(collection(db, "posts"));
        const reviewsSnap = await getDocs(collection(db, "reviews"));
        const commentsSnap = await getDocs(collectionGroup(db, "comments"));

        setStats({
          destinations: destSnap.size,
          users: usersSnap.size,
          posts: postsSnap.size,
          interactions: reviewsSnap.size + commentsSnap.size
        });

        // Tính biểu đồ: bài đăng + đánh giá theo ngày (7 ngày gần nhất)
        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const last7 = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          last7.push({ date: d, name: dayNames[d.getDay()], posts: 0, reviews: 0 });
        }

        postsSnap.docs.forEach(doc => {
          const created = doc.data().createdAt?.toDate?.();
          if (created) {
            const dayStr = created.toDateString();
            const match = last7.find(d => d.date.toDateString() === dayStr);
            if (match) match.posts++;
          }
        });

        reviewsSnap.docs.forEach(doc => {
          const created = doc.data().createdAt?.toDate?.();
          if (created) {
            const dayStr = created.toDateString();
            const match = last7.find(d => d.date.toDateString() === dayStr);
            if (match) match.reviews++;
          }
        });

        setChartData(last7.map(d => ({ name: d.name, 'Bài đăng': d.posts, 'Đánh giá': d.reviews })));
      } catch (error) {
        console.error("Lỗi khi lấy dữ liệu thống kê:", error);
      }

      try {
        const recentQ = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(4));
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
        <h2 className="text-3xl font-bold text-white">Chào Admin 👋</h2>
        <p className="text-slate-400">Dưới đây là những gì đang diễn ra với ứng dụng của bạn.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={MapPin} 
          label="Tổng điểm đến" 
          value={stats.destinations} 
          trend="up" 
          trendValue={`${stats.destinations} địa điểm`} 
          color="bg-primary"
          to="/destinations"
        />
        <StatCard 
          icon={Users} 
          label="Tổng người dùng" 
          value={stats.users} 
          trend="up" 
          trendValue={`${stats.users} tài khoản`} 
          color="bg-secondary"
          to="/users"
        />
        <StatCard 
          icon={MessageSquare} 
          label="Tổng bài đăng" 
          value={stats.posts} 
          trend="up" 
          trendValue={`${stats.posts} bài`} 
          color="bg-accent"
          to="/posts"
        />
        <StatCard 
          icon={TrendingUp} 
          label="Lượt tương tác" 
          value={stats.interactions} 
          trend="up" 
          trendValue={`${stats.interactions} lượt`} 
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 glass-panel p-6">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold">Hoạt động 7 ngày qua</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorReviews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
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
                  allowDecimals={false}
                />
                <Tooltip 
                  contentStyle={{backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                  itemStyle={{color: '#fff'}}
                />
                <Area 
                  type="monotone" 
                  dataKey="Bài đăng" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorPosts)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="Đánh giá" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorReviews)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activity */}
        <RecentActivity
          activities={recentActivities}
          onDeletePost={(id) => {
            setRecentActivities(prev => prev.filter(p => p.id !== id));
            setStats(prev => ({ ...prev, posts: Math.max(0, prev.posts - 1) }));
          }}
        />
      </div>
    </div>
  );
}

export default Dashboard;
