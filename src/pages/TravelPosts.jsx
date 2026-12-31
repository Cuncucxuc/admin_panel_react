import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, deleteDoc, doc, addDoc, updateDoc } from 'firebase/firestore';
import { 
  MessageSquare, 
  Trash2, 
  User, 
  Clock,
  Eye,
  Loader2,
  Plus,
  Edit2,
  X,
  Image as ImageIcon
} from 'lucide-react';

function TravelPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPost, setCurrentPost] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'Phổ biến',
    imageUrls: [],
    userName: 'Admin',
    userAvatarUrl: '',
    location: ''
  });

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "posts"));
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPosts(docs);
    } catch (error) {
      console.error("Lỗi khi lấy bài đăng:", error);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa bài đăng này?")) {
      try {
        await deleteDoc(doc(db, "posts", id));
        fetchPosts();
      } catch (error) {
        console.error("Lỗi khi xóa:", error);
        alert("Xóa bài đăng thất bại. Vui lòng thử lại!");
      }
    }
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    setUploading(true);
    try {
      const uploadedUrls = await Promise.all(files.map(async (file) => {
        const data = new FormData();
        data.append("file", file);
        data.append("upload_preset", "ml_default");
        data.append("cloud_name", "djde6itca");
        const resp = await fetch(`https://api.cloudinary.com/v1_1/djde6itca/image/upload`, {
          method: "POST",
          body: data
        });
        if (!resp.ok) {
          throw new Error(`Upload thất bại (${resp.status})`);
        }
        const result = await resp.json();
        if (!result.secure_url) {
          throw new Error(result.error?.message || "Không nhận được URL ảnh");
        }
        return result.secure_url;
      }));
      setFormData({ ...formData, imageUrls: [...(formData.imageUrls || []), ...uploadedUrls] });
    } catch (error) {
      console.error("Lỗi upload:", error);
      alert("Tải ảnh lên thất bại: " + (error.message || "Vui lòng thử lại!"));
    }
    setUploading(false);
  };

  const removeImage = (index) => {
    const newUrls = formData.imageUrls.filter((_, i) => i !== index);
    setFormData({ ...formData, imageUrls: newUrls });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (currentPost) {
        await updateDoc(doc(db, "posts", currentPost.id), {
          ...formData,
          updatedAt: new Date()
        });
      } else {
        await addDoc(collection(db, "posts"), {
          ...formData,
          createdAt: new Date()
        });
      }
      setIsModalOpen(false);
      fetchPosts();
      resetForm();
    } catch (error) {
      console.error("Lỗi khi lưu:", error);
      alert("Lưu bài đăng thất bại. Vui lòng thử lại!");
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      category: 'Phổ biến',
      imageUrls: [],
      userName: 'Admin',
      userAvatarUrl: '',
      location: ''
    });
    setCurrentPost(null);
  };

  const openEditModal = (post) => {
    setCurrentPost(post);
    setFormData({
      title: post.title || '',
      content: post.content || '',
      category: post.category || 'Phổ biến',
      imageUrls: post.imageUrls || [],
      userName: post.userName || 'Admin',
      userAvatarUrl: post.userAvatarUrl || '',
      location: post.location || ''
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý bài đăng</h2>
          <p className="text-slate-400 text-sm">Xem và quản lý các bài chia sẻ từ cộng đồng.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="btn-primary"
        >
          <Plus size={20} />
          Thêm bài đăng
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
            <p className="text-slate-500">Đang tải bài đăng...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="col-span-full py-20 text-center glass-panel">
            <MessageSquare className="mx-auto text-slate-600 mb-2" size={48} />
            <p className="text-slate-500 text-lg font-medium">Chưa có bài đăng nào</p>
          </div>
        ) : posts.map((post) => (
          <div key={post.id} className="glass-card overflow-hidden flex flex-col group">
            {post.imageUrls && post.imageUrls[0] && (
              <div className="h-48 overflow-hidden relative">
                <img src={post.imageUrls[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-4 right-4 flex gap-2">
                  <span className="px-2 py-1 bg-black/40 backdrop-blur-md rounded text-[10px] uppercase font-bold text-white">
                    {post.category || 'Phổ biến'}
                  </span>
                </div>
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary overflow-hidden">
                  {post.userAvatarUrl ? (
                    <img src={post.userAvatarUrl} alt="avatar" />
                  ) : (
                    <User size={16} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white line-clamp-1">{post.userName || 'Người dùng'}</p>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock size={10} />
                    {post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString('vi-VN') : 'Mới đây'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-lg text-white mb-2 line-clamp-1">{post.title}</h3>
                <p className="text-sm text-slate-400 line-clamp-3 leading-relaxed">
                  {post.content}
                </p>
              </div>

              <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/5">
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Eye size={14} />
                  <span>{post.views ?? 0} lượt xem</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => openEditModal(post)}
                    className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(post.id)}
                    className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="glass-panel w-full max-w-2xl my-auto relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">{currentPost ? 'Chỉnh sửa bài đăng' : 'Thêm bài đăng mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Tiêu đề bài đăng</label>
                <input 
                  required
                  type="text" 
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="Nhập tiêu đề..." 
                  className="input-field" 
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Nội dung</label>
                <textarea 
                  required
                  rows="4"
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  placeholder="Nhập nội dung chia sẻ..." 
                  className="input-field resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Danh mục</label>
                  <select 
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="input-field"
                  >
                    <option>Phổ biến</option>
                    <option>Thiên nhiên</option>
                    <option>Văn hóa</option>
                    <option>Ẩm thực</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Địa điểm</label>
                  <input 
                    type="text" 
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="VD: Thái Nguyên" 
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Hình ảnh</label>
                <div className="flex flex-col gap-4">
                  {/* Grid ảnh đã upload */}
                  {formData.imageUrls && formData.imageUrls.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {formData.imageUrls.map((url, index) => (
                        <div key={index} className="relative h-24 rounded-xl overflow-hidden group">
                          <img src={url} alt={`preview-${index}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="p-1.5 bg-red-500 rounded-lg text-white"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          {index === 0 && (
                            <span className="absolute top-1 left-1 text-[10px] bg-primary px-1.5 py-0.5 rounded font-bold">Chính</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Nút thêm ảnh */}
                  <div className="flex items-center justify-center w-full">
                    <label className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:bg-white/5 transition-all ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                      <div className="flex flex-col items-center justify-center">
                        {uploading ? (
                          <Loader2 className="animate-spin text-primary" size={24} />
                        ) : (
                          <>
                            <ImageIcon className="text-slate-500 mb-1" size={20} />
                            <p className="text-xs text-slate-500">Thêm ảnh (có thể chọn nhiều)</p>
                          </>
                        )}
                      </div>
                      <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" multiple />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={loading || uploading}
                  className="btn-primary min-w-[120px] justify-center"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (currentPost ? 'Cập nhật' : 'Thêm mới')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TravelPosts;
