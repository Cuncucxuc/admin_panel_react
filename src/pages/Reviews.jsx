import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import {
  Star,
  Trash2,
  Loader2,
  Search,
  User,
  MessageCircle,
  MapPin,
  Calendar
} from 'lucide-react';

const StarRating = ({ rating }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        size={14}
        className={star <= rating ? 'text-yellow-400' : 'text-slate-600'}
        fill={star <= rating ? 'currentColor' : 'none'}
      />
    ))}
  </div>
);

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [destinations, setDestinations] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filterRating, setFilterRating] = useState('Tất cả');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch destinations để map tên
      const destSnap = await getDocs(collection(db, 'destinations'));
      const destMap = {};
      destSnap.docs.forEach((d) => {
        destMap[d.id] = d.data().name || 'Không rõ';
      });
      setDestinations(destMap);

      // Fetch reviews
      const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setReviews(data);
    } catch (error) {
      console.error('Lỗi khi lấy đánh giá:', error);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc muốn xóa đánh giá này?')) {
      try {
        await deleteDoc(doc(db, 'reviews', id));
        setReviews((prev) => prev.filter((r) => r.id !== id));
      } catch (error) {
        console.error('Lỗi khi xóa:', error);
        alert('Xóa đánh giá thất bại. Vui lòng thử lại!');
      }
    }
  };

  const filtered = reviews.filter((r) => {
    const matchSearch =
      r.userName?.toLowerCase().includes(searchText.toLowerCase()) ||
      r.comment?.toLowerCase().includes(searchText.toLowerCase()) ||
      r.how?.toLowerCase().includes(searchText.toLowerCase()) ||
      destinations[r.destinationId]?.toLowerCase().includes(searchText.toLowerCase());
    const matchRating =
      filterRating === 'Tất cả' || r.rating === parseInt(filterRating);
    return matchSearch && matchRating;
  });

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length).toFixed(1)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Đánh giá của người dùng</h2>
          <p className="text-slate-400 text-sm">Xem và quản lý các đánh giá từ cộng đồng.</p>
        </div>
        <div className="flex gap-3">
          <div className="glass-panel px-4 py-2 flex items-center gap-2">
            <Star size={16} className="text-yellow-400" fill="currentColor" />
            <span className="text-sm font-bold text-white">{avgRating}</span>
            <span className="text-sm text-slate-400">/ 5</span>
          </div>
          <div className="glass-panel px-4 py-2 flex items-center gap-2">
            <MessageCircle size={16} className="text-primary" />
            <span className="text-sm font-bold text-white">{reviews.length}</span>
            <span className="text-sm text-slate-400">đánh giá</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input
            type="text"
            placeholder="Tìm theo tên, nội dung, địa điểm..."
            className="input-field pl-10"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <select
          className="input-field md:w-44"
          value={filterRating}
          onChange={(e) => setFilterRating(e.target.value)}
        >
          <option>Tất cả</option>
          <option value="5">⭐⭐⭐⭐⭐ 5 sao</option>
          <option value="4">⭐⭐⭐⭐ 4 sao</option>
          <option value="3">⭐⭐⭐ 3 sao</option>
          <option value="2">⭐⭐ 2 sao</option>
          <option value="1">⭐ 1 sao</option>
        </select>
      </div>

      {/* Reviews Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
          <p className="text-slate-500">Đang tải đánh giá...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center glass-panel">
          <MessageCircle className="mx-auto text-slate-600 mb-2" size={48} />
          <p className="text-slate-500 text-lg font-medium">Không có đánh giá nào</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((review) => (
            <div key={review.id} className="glass-card p-5 flex flex-col gap-4 group">
              {/* User info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden border border-white/10 shrink-0">
                    {review.userImageUrl && review.userImageUrl !== 'null' ? (
                      <img src={review.userImageUrl} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User size={18} className="text-primary" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">{review.userName || 'Người dùng'}</p>
                    <p className="text-xs text-slate-500">{review.userId}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(review.id)}
                  className="p-2 hover:bg-red-500/10 rounded-lg text-slate-600 hover:text-red-400 transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-2">
                <StarRating rating={review.rating} />
                <span className="text-sm font-bold text-yellow-400">{review.rating}/5</span>
              </div>

              {/* Comment */}
              <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                {review.comment || review.how || <span className="text-slate-500 italic">Không có nội dung</span>}
              </p>

              {/* Footer */}
              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1">
                  <MapPin size={12} />
                  <span className="line-clamp-1">{destinations[review.destinationId] || review.destinationId || 'Không rõ'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar size={12} />
                  <span>
                    {review.createdAt?.toDate
                      ? review.createdAt.toDate().toLocaleDateString('vi-VN')
                      : 'Mới đây'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Reviews;
