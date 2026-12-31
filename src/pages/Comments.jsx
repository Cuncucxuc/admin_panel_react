import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, deleteDoc, doc, collectionGroup } from 'firebase/firestore';
import {
  MessageCircle,
  Trash2,
  Loader2,
  Search,
  User,
  Calendar,
  FileText,
  Star,
  MapPin
} from 'lucide-react';

function Comments() {
  const [items, setItems] = useState([]);
  const [posts, setPosts] = useState({});
  const [destinations, setDestinations] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'comments' | 'reviews'

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Map tên bài đăng
      const postsSnap = await getDocs(collection(db, 'posts'));
      const postsMap = {};
      postsSnap.docs.forEach((d) => {
        postsMap[d.id] = d.data().title || d.data().content?.slice(0, 40) || 'Không rõ';
      });
      setPosts(postsMap);

      // Map tên điểm đến
      const destSnap = await getDocs(collection(db, 'destinations'));
      const destMap = {};
      destSnap.docs.forEach((d) => {
        destMap[d.id] = d.data().name || 'Không rõ';
      });
      setDestinations(destMap);

      // Lấy comments từ subcollection posts > comments
      const commentsSnap = await getDocs(collectionGroup(db, 'comments'));
      const commentItems = commentsSnap.docs.map((d) => ({
        id: d.id,
        type: 'comment',
        postId: d.ref.parent?.parent?.id || '',
        ...d.data(),
        _ref: d.ref
      }));

      // Lấy reviews
      const reviewsSnap = await getDocs(collection(db, 'reviews'));
      const reviewItems = reviewsSnap.docs.map((d) => ({
        id: d.id,
        type: 'review',
        ...d.data(),
        _ref: d.ref
      }));

      // Gộp và sắp xếp mới nhất lên đầu
      const all = [...commentItems, ...reviewItems].sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || new Date(0);
        const bTime = b.createdAt?.toDate?.() || new Date(0);
        return bTime - aTime;
      });

      setItems(all);
    } catch (error) {
      console.error('Lỗi khi lấy dữ liệu:', error);
    }
    setLoading(false);
  };

  const handleDelete = async (item) => {
    if (window.confirm('Xác nhận xóa?')) {
      try {
        await deleteDoc(item._ref);
        setItems((prev) => prev.filter((c) => !(c.id === item.id && c.type === item.type)));
      } catch (error) {
        console.error('Lỗi khi xóa:', error);
        alert('Xóa thất bại. Vui lòng thử lại!');
      }
    }
  };

  const getContent = (c) => c.thrilled || c.comment || c.how || c.content || c.text || c.message || '';

  const filtered = items.filter((c) => {
    const text = searchText.toLowerCase();
    const matchSearch =
      c.userName?.toLowerCase().includes(text) ||
      getContent(c).toLowerCase().includes(text) ||
      c.userEmail?.toLowerCase().includes(text);
    const matchTab =
      activeTab === 'all' ||
      (activeTab === 'comments' && c.type === 'comment') ||
      (activeTab === 'reviews' && c.type === 'review');
    return matchSearch && matchTab;
  });

  const commentCount = items.filter(i => i.type === 'comment').length;
  const reviewCount = items.filter(i => i.type === 'review').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý bình luận & đánh giá</h2>
          <p className="text-slate-400 text-sm">Xem và xóa các nội dung không phù hợp.</p>
        </div>
        <div className="flex gap-3">
          <div className="glass-panel px-4 py-2 flex items-center gap-2">
            <MessageCircle size={15} className="text-primary" />
            <span className="text-sm font-bold text-white">{commentCount}</span>
            <span className="text-sm text-slate-400">bình luận</span>
          </div>
          <div className="glass-panel px-4 py-2 flex items-center gap-2">
            <Star size={15} className="text-yellow-400" fill="currentColor" />
            <span className="text-sm font-bold text-white">{reviewCount}</span>
            <span className="text-sm text-slate-400">đánh giá</span>
          </div>
        </div>
      </div>

      {/* Search + Tabs */}
      <div className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Tìm theo tên, nội dung, email..."
            className="input-field pl-10"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div className="flex gap-2 shrink-0">
          {[['all','Tất cả'], ['comments','Bình luận'], ['reviews','Đánh giá']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setActiveTab(val)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === val
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-sm uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Loại</th>
                <th className="px-6 py-4 font-semibold">Người dùng</th>
                <th className="px-6 py-4 font-semibold">Nội dung</th>
                <th className="px-6 py-4 font-semibold">Thuộc về</th>
                <th className="px-6 py-4 font-semibold">Thời gian</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
                    <p className="text-slate-500">Đang tải...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <MessageCircle className="mx-auto text-slate-600 mb-2" size={48} />
                    <p className="text-slate-500">Không có dữ liệu</p>
                  </td>
                </tr>
              ) : filtered.map((item, idx) => (
                <tr key={`${item.type}-${item.id}-${idx}`} className="hover:bg-white/[0.02] transition-colors group">
                  {/* Loại */}
                  <td className="px-6 py-4">
                    {item.type === 'review' ? (
                      <span className="flex items-center gap-1.5 px-2.5 py-1 bg-yellow-400/10 text-yellow-400 rounded-full text-xs font-semibold w-fit">
                        <Star size={11} fill="currentColor" /> Đánh giá
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold w-fit">
                        <MessageCircle size={11} /> Bình luận
                      </span>
                    )}
                  </td>

                  {/* User */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden border border-white/10 shrink-0">
                        {item.userImageUrl && item.userImageUrl !== 'null' ? (
                          <img src={item.userImageUrl} alt="avatar" className="w-full h-full object-cover" />
                        ) : item.userAvatarUrl && item.userAvatarUrl !== 'null' ? (
                          <img src={item.userAvatarUrl} alt="avatar" className="w-full h-full object-cover" />
                        ) : (
                          <User size={16} className="text-primary" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-white text-sm">{item.userName || 'Ẩn danh'}</p>
                        <p className="text-xs text-slate-500">{item.userEmail || item.userId || ''}</p>
                      </div>
                    </div>
                  </td>

                  {/* Content */}
                  <td className="px-6 py-4 max-w-xs">
                    <div className="space-y-1">
                      {item.type === 'review' && item.rating && (
                        <div className="flex items-center gap-0.5">
                          {[1,2,3,4,5].map(s => (
                            <Star key={s} size={11} className={s <= item.rating ? 'text-yellow-400' : 'text-slate-600'} fill={s <= item.rating ? 'currentColor' : 'none'} />
                          ))}
                        </div>
                      )}
                      <p className="text-sm text-slate-300 line-clamp-2">
                        {getContent(item) || <span className="text-slate-600 italic">Không có nội dung</span>}
                      </p>
                    </div>
                  </td>

                  {/* Thuộc về */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-300 text-sm">
                      {item.type === 'review' ? (
                        <>
                          <MapPin size={13} className="text-slate-500 shrink-0" />
                          <span className="line-clamp-1">{destinations[item.destinationId] || item.destinationId || 'Không rõ'}</span>
                        </>
                      ) : (
                        <>
                          <FileText size={13} className="text-slate-500 shrink-0" />
                          <span className="line-clamp-1">{posts[item.postId] || item.postId || 'Không rõ'}</span>
                        </>
                      )}
                    </div>
                  </td>

                  {/* Time */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Calendar size={14} />
                      {item.createdAt?.toDate
                        ? item.createdAt.toDate().toLocaleDateString('vi-VN')
                        : 'Mới đây'}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDelete(item)}
                      className="p-2 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-400 transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      title="Xóa"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Comments;
