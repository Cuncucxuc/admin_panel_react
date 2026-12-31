import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, addDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import {
  Bell, Plus, Trash2, X, Loader2, Send, Calendar, Users
} from 'lucide-react';

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    target: 'all' // 'all' hoặc userId cụ thể
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error('Lỗi:', error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'notifications'), {
        ...formData,
        createdAt: new Date(),
        read: false
      });
      setIsModalOpen(false);
      setFormData({ title: '', body: '', target: 'all' });
      fetchNotifications();
    } catch (error) {
      console.error('Lỗi:', error);
      alert('Gửi thông báo thất bại. Vui lòng thử lại!');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Xác nhận xóa thông báo này?')) {
      try {
        await deleteDoc(doc(db, 'notifications', id));
        setNotifications(prev => prev.filter(n => n.id !== id));
      } catch (error) {
        console.error('Lỗi:', error);
        alert('Xóa thông báo thất bại. Vui lòng thử lại!');
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý thông báo</h2>
          <p className="text-slate-400 text-sm">Gửi thông báo đến người dùng ứng dụng.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus size={20} /> Gửi thông báo
        </button>
      </div>

      {/* Danh sách */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-sm uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Tiêu đề</th>
                <th className="px-6 py-4 font-semibold">Nội dung</th>
                <th className="px-6 py-4 font-semibold">Đối tượng</th>
                <th className="px-6 py-4 font-semibold">Thời gian</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center">
                    <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
                    <p className="text-slate-500">Đang tải...</p>
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center">
                    <Bell className="mx-auto text-slate-600 mb-2" size={48} />
                    <p className="text-slate-500">Chưa có thông báo nào</p>
                  </td>
                </tr>
              ) : notifications.map(noti => (
                <tr key={noti.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-white text-sm">{noti.title}</p>
                  </td>
                  <td className="px-6 py-4 max-w-xs">
                    <p className="text-sm text-slate-300 line-clamp-2">{noti.body}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1.5 text-sm text-slate-400">
                      <Users size={13} />
                      {noti.target === 'all' ? 'Tất cả' : noti.target}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Calendar size={14} />
                      {noti.createdAt?.toDate ? noti.createdAt.toDate().toLocaleDateString('vi-VN') : 'Mới đây'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleDelete(noti.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-400 transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal gửi thông báo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="glass-panel w-full max-w-lg relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">Gửi thông báo mới</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg"><X size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Tiêu đề</label>
                <input required type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="VD: Cập nhật mới" className="input-field" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Nội dung</label>
                <textarea required rows="3" value={formData.body} onChange={(e) => setFormData({...formData, body: e.target.value})} placeholder="Nội dung thông báo..." className="input-field resize-none" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Gửi đến</label>
                <select value={formData.target} onChange={(e) => setFormData({...formData, target: e.target.value})} className="input-field">
                  <option value="all">Tất cả người dùng</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Hủy</button>
                <button type="submit" disabled={loading} className="btn-primary min-w-[120px] justify-center">
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <><Send size={16} /> Gửi</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Notifications;
