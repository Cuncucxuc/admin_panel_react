import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, deleteDoc, doc, addDoc, updateDoc } from 'firebase/firestore';
import { 
  Users as UsersIcon, 
  Trash2, 
  Mail, 
  Shield, 
  Calendar,
  MoreVertical,
  Loader2,
  CheckCircle2,
  Plus,
  Edit2,
  X
} from 'lucide-react';

function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    role: 'Thành viên',
    status: 'Hoạt động',
    photoURL: ''
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(docs);
    } catch (error) {
      console.error("Lỗi khi lấy người dùng:", error);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa người dùng này?")) {
      try {
        await deleteDoc(doc(db, "users", id));
        fetchUsers();
      } catch (error) {
        console.error("Lỗi khi xóa:", error);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (currentUser) {
        await updateDoc(doc(db, "users", currentUser.id), {
          ...formData,
          updatedAt: new Date()
        });
      } else {
        await addDoc(collection(db, "users"), {
          ...formData,
          createdAt: new Date()
        });
      }
      setIsModalOpen(false);
      fetchUsers();
      resetForm();
    } catch (error) {
      console.error("Lỗi khi lưu:", error);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      displayName: '',
      email: '',
      role: 'Thành viên',
      status: 'Hoạt động',
      photoURL: ''
    });
    setCurrentUser(null);
  };

  const openEditModal = (user) => {
    setCurrentUser(user);
    setFormData({
      displayName: user.displayName || '',
      email: user.email || '',
      role: user.role || 'Thành viên',
      status: user.status || 'Hoạt động',
      photoURL: user.photoURL || ''
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý người dùng</h2>
          <p className="text-slate-400 text-sm">Quản lý tài khoản và quyền hạn người dùng.</p>
        </div>
        <div className="flex gap-3">
          <div className="glass-panel px-4 py-2 flex items-center gap-2">
            <span className="text-sm text-slate-400 font-medium">Tổng số:</span>
            <span className="text-sm font-bold text-white">{users.length}</span>
          </div>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="btn-primary"
          >
            <Plus size={20} />
            Thêm người dùng
          </button>
        </div>
        <div className="glass-panel px-4 py-2 flex items-center gap-2">
          <span className="text-sm text-slate-400 font-medium">Tổng số:</span>
          <span className="text-sm font-bold text-white">{users.length}</span>
        </div>
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-sm uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Người dùng</th>
                <th className="px-6 py-4 font-semibold">Vai trò</th>
                <th className="px-6 py-4 font-semibold">Trạng thái</th>
                <th className="px-6 py-4 font-semibold">Ngày tham gia</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
                    <p className="text-slate-500">Đang tải người dùng...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <UsersIcon className="mx-auto text-slate-600 mb-2" size={48} />
                    <p className="text-slate-500">Chưa có người dùng nào</p>
                  </td>
                </tr>
              ) : users.map((user) => (
                <tr key={user.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center overflow-hidden border border-white/10">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt="avatar" />
                        ) : (
                          <span className="text-primary font-bold">{user.displayName?.charAt(0) || 'U'}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-white">{user.displayName || 'Người dùng'}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <Mail size={12} />
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Shield size={14} className="text-primary" />
                      <span className="text-sm font-medium text-slate-300">{user.role || 'Thành viên'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className={user.status === 'Đã khóa' ? 'text-red-400' : 'text-secondary'} />
                      <span className={`text-sm font-medium ${user.status === 'Đã khóa' ? 'text-red-400' : 'text-secondary'}`}>
                        {user.status || 'Hoạt động'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Calendar size={14} />
                      {user.createdAt?.toDate ? user.createdAt.toDate().toLocaleDateString('vi-VN') : '12/05/2026'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => openEditModal(user)}
                        className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(user.id)}
                        className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="glass-panel w-full max-w-lg relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">{currentUser ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Tên hiển thị</label>
                <input 
                  required
                  type="text" 
                  value={formData.displayName}
                  onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                  placeholder="VD: Nguyễn Văn A" 
                  className="input-field" 
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Email</label>
                <input 
                  required
                  type="email" 
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="VD: email@example.com" 
                  className="input-field" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Vai trò</label>
                  <select 
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="input-field"
                  >
                    <option>Thành viên</option>
                    <option>Quản trị viên</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Trạng thái</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="input-field"
                  >
                    <option>Hoạt động</option>
                    <option>Đã khóa</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">URL Ảnh đại diện (Tùy chọn)</label>
                <input 
                  type="url" 
                  value={formData.photoURL}
                  onChange={(e) => setFormData({...formData, photoURL: e.target.value})}
                  placeholder="https://..." 
                  className="input-field" 
                />
              </div>

              <div className="flex justify-end gap-3 pt-6 mt-4 border-t border-white/5">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="btn-primary min-w-[120px] justify-center"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (currentUser ? 'Cập nhật' : 'Thêm mới')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Users;
