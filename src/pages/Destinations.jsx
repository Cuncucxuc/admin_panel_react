import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Image as ImageIcon,
  X,
  Loader2,
  MapPin,
  Star,
  Tag
} from 'lucide-react';

// Modal chi tiết điểm đến
const DestDetailModal = ({ dest, onClose, onDelete, onEdit }) => {
  if (!dest) return null;
  return (
    <div style={{position:'fixed', inset:0, zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:'1rem'}}>
      <div style={{position:'absolute', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)'}} onClick={onClose} />
      <div className="glass-panel w-full max-w-lg relative animate-fade-in overflow-y-auto" style={{zIndex:10000, maxHeight:'90vh'}}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h3 className="text-lg font-bold">Chi tiết điểm đến</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg">
            <X size={20} />
          </button>
        </div>

        {/* Ảnh */}
        <div className="h-52 overflow-hidden bg-white/5 flex items-center justify-center">
          {dest.imageUrl ? (
            <img src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon size={48} className="text-slate-600" />
          )}
        </div>

        {/* Nội dung */}
        <div className="p-5 space-y-4">
          <div>
            <h4 className="text-xl font-bold text-white">{dest.name}</h4>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-slate-400 text-sm">
              <MapPin size={14} className="text-primary" />
              <span>{dest.location}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 text-sm">
              <Tag size={14} className="text-secondary" />
              <span>{dest.category}</span>
            </div>
            <div className="flex items-center gap-1 text-accent text-sm font-bold">
              <Star size={14} fill="currentColor" />
              <span>{dest.rating}</span>
            </div>
          </div>

          {dest.description && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Mô tả</p>
              <p className="text-sm text-slate-300 leading-relaxed">{dest.description}</p>
            </div>
          )}

          {/* Nút hành động */}
          <div className="flex gap-3 pt-2 border-t border-white/5">
            <button
              onClick={() => { onEdit(dest); onClose(); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors font-medium text-sm"
            >
              <Edit2 size={15} />
              Chỉnh sửa
            </button>
            <button
              onClick={() => onDelete(dest.id)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors font-medium text-sm"
            >
              <Trash2 size={15} />
              Xóa điểm đến
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function Destinations() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentDest, setCurrentDest] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả danh mục');
  const [detailDest, setDetailDest] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    description: '',
    imageUrl: '',
    imageUrls: [],
    category: 'Lịch sử',
    rating: 4.5,
    highlights: [],
    historicalEvents: [] // [{year, event}]
  });

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, "destinations"));
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDestinations(docs);
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu:", error);
    }
    setLoading(false);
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
      // Gộp với ảnh cũ, lưu vào imageUrls (mảng) và imageUrl (ảnh đầu tiên để tương thích)
      const newUrls = [...(formData.imageUrls || (formData.imageUrl ? [formData.imageUrl] : [])), ...uploadedUrls];
      setFormData({ ...formData, imageUrls: newUrls, imageUrl: newUrls[0] || '' });
    } catch (error) {
      console.error("Lỗi upload:", error);
      alert("Tải ảnh lên thất bại: " + (error.message || "Vui lòng thử lại!"));
    }
    setUploading(false);
  };

  const removeImage = (index) => {
    const newUrls = (formData.imageUrls || [formData.imageUrl]).filter((_, i) => i !== index);
    setFormData({ ...formData, imageUrls: newUrls, imageUrl: newUrls[0] || '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const parsedRating = parseFloat(formData.rating);
      const dataToSave = {
        name: formData.name,
        location: formData.location,
        description: formData.description,
        imageUrl: formData.imageUrl || formData.imageUrls?.[0] || '',
        imageUrls: (formData.imageUrls || []).filter(Boolean),
        category: formData.category,
        rating: Number.isNaN(parsedRating) ? 4.5 : Math.min(5, Math.max(1, parsedRating)),
        highlights: formData.highlights || [],
        historicalEvents: formData.historicalEvents || []
      };
      if (currentDest) {
        await updateDoc(doc(db, "destinations", currentDest.id), dataToSave);
      } else {
        await addDoc(collection(db, "destinations"), dataToSave);
      }
      setIsModalOpen(false);
      fetchDestinations();
      resetForm();
    } catch (error) {
      console.error("Lỗi khi lưu:", error);
      alert("Lưu điểm đến thất bại. Vui lòng thử lại!");
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Xác nhận xóa điểm đến này?")) {
      try {
        await deleteDoc(doc(db, "destinations", id));
        setDestinations(prev => prev.filter(d => d.id !== id));
        setDetailDest(null);
      } catch (error) {
        console.error("Lỗi khi xóa:", error);
        alert("Xóa điểm đến thất bại. Vui lòng thử lại!");
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      location: '',
      description: '',
      imageUrl: '',
      imageUrls: [],
      category: 'Lịch sử',
      rating: 4.5,
      highlights: [],
      historicalEvents: []
    });
    setCurrentDest(null);
  };

  const openEditModal = (dest) => {
    setCurrentDest(dest);
    setFormData({
      ...dest,
      imageUrls: dest.imageUrls || (dest.imageUrl ? [dest.imageUrl] : []),
      historicalEvents: dest.historicalEvents || []
    });
    setIsModalOpen(true);
  };

  const addHistoricalEvent = () => {
    setFormData({ ...formData, historicalEvents: [...formData.historicalEvents, { year: '', event: '' }] });
  };

  const updateHistoricalEvent = (index, field, value) => {
    const events = [...formData.historicalEvents];
    events[index][field] = value;
    setFormData({ ...formData, historicalEvents: events });
  };

  const removeHistoricalEvent = (index) => {
    setFormData({ ...formData, historicalEvents: formData.historicalEvents.filter((_, i) => i !== index) });
  };

  const addHighlight = () => {
    setFormData({ ...formData, highlights: [...(formData.highlights || []), ''] });
  };

  const updateHighlight = (index, value) => {
    const items = [...(formData.highlights || [])];
    items[index] = value;
    setFormData({ ...formData, highlights: items });
  };

  const removeHighlight = (index) => {
    setFormData({ ...formData, highlights: (formData.highlights || []).filter((_, i) => i !== index) });
  };

  const filteredDestinations = destinations.filter((dest) => {
    const matchSearch = dest.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      dest.location?.toLowerCase().includes(searchText.toLowerCase());
    const matchCategory = selectedCategory === 'Tất cả danh mục' || dest.category?.toLowerCase() === selectedCategory.toLowerCase();
    return matchSearch && matchCategory;
  });

  const categories = (() => {
    const raw = destinations.map(d => d.category).filter(Boolean).map(c => c.trim());
    const unique = [];
    const seen = new Set();
    raw.forEach(c => {
      const lower = c.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        unique.push(c);
      }
    });
    return ['Tất cả danh mục', ...unique];
  })();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý điểm đến</h2>
          <p className="text-slate-400 text-sm">Thêm, sửa hoặc xóa các địa điểm du lịch.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="btn-primary"
        >
          <Plus size={20} />
          Thêm địa điểm
        </button>
      </div>

      {/* Filters & Search */}
      <div className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Tìm kiếm địa điểm..." 
            className="input-field pl-10"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <select
            className="input-field md:w-40"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map(cat => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Destinations Table */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-xs sm:text-sm uppercase tracking-wider">
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Địa điểm</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Vị trí</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Danh mục</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Đánh giá</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && destinations.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-3 py-8 sm:px-6 sm:py-12 text-center">
                    <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
                    <p className="text-slate-500">Đang tải dữ liệu...</p>
                  </td>
                </tr>
              ) : filteredDestinations.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-3 py-8 sm:px-6 sm:py-12 text-center">
                    <Search className="mx-auto text-slate-600 mb-2" size={48} />
                    <p className="text-slate-500">Không tìm thấy kết quả nào</p>
                  </td>
                </tr>
              ) : filteredDestinations.map((dest) => (
                <tr key={dest.id} className="hover:bg-white/[0.04] transition-colors group cursor-pointer" onClick={() => setDetailDest(dest)}>
                  <td className="px-3 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white/5 overflow-hidden flex-shrink-0">
                        {dest.imageUrl ? (
                          <img src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon size={18} className="text-slate-600" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-white text-sm sm:text-base">{dest.name}</p>
                        <p className="text-xs text-slate-500 line-clamp-1">{dest.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs sm:text-sm whitespace-nowrap">
                      <MapPin size={13} className="shrink-0 text-primary" />
                      {dest.location}
                    </div>
                  </td>
                  <td className="px-3 py-3 sm:px-6 sm:py-4">
                    <span className="px-2.5 py-0.5 bg-primary/10 text-primary text-[10px] sm:text-xs font-semibold rounded-full whitespace-nowrap">
                      {dest.category}
                    </span>
                  </td>
                  <td className="px-3 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-center gap-1 text-accent text-xs sm:text-sm">
                      <Star size={13} fill="currentColor" />
                      <span className="font-bold">{dest.rating}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 sm:px-6 sm:py-4 text-right">
                    <div className="flex items-center justify-end gap-1 sm:gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); openEditModal(dest); }}
                        className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(dest.id); }}
                        className="p-1.5 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal chi tiết */}
      {detailDest && (
        <DestDetailModal
          dest={detailDest}
          onClose={() => setDetailDest(null)}
          onDelete={handleDelete}
          onEdit={openEditModal}
        />
      )}

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="glass-panel w-full max-w-2xl my-auto relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">{currentDest ? 'Chỉnh sửa địa điểm' : 'Thêm địa điểm mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Tên địa điểm</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="VD: Hồ Núi Cốc" 
                    className="input-field" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Vị trí</label>
                  <input 
                    required
                    type="text" 
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="VD: Đại Từ, Thái Nguyên" 
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Mô tả</label>
                <textarea 
                  required
                  rows="4"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Nhập mô tả chi tiết..." 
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
                    {!['Lịch sử', 'Danh thắng', 'Văn hóa', 'Tâm linh', 'Khảo cổ', 'Thiên nhiên'].includes(formData.category) && formData.category && (
                      <option value={formData.category}>{formData.category}</option>
                    )}
                    <option>Lịch sử</option>
                    <option>Danh thắng</option>
                    <option>Văn hóa</option>
                    <option>Tâm linh</option>
                    <option>Khảo cổ</option>
                    <option>Thiên nhiên</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Đánh giá (1-5)</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    min="1" 
                    max="5"
                    value={formData.rating}
                    onChange={(e) => setFormData({...formData, rating: e.target.value === '' ? '' : parseFloat(e.target.value)})}
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Hình ảnh</label>
                <div className="flex flex-col gap-4">
                  {/* Grid ảnh đã upload */}
                  {(formData.imageUrls?.length > 0 || formData.imageUrl) && (
                    <div className="grid grid-cols-3 gap-2">
                      {(formData.imageUrls || [formData.imageUrl]).filter(Boolean).map((url, index) => (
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

              {/* Điểm nổi bật */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-400">Điểm nổi bật</label>
                  <button type="button" onClick={addHighlight} className="text-xs text-primary hover:underline">+ Thêm</button>
                </div>
                {formData.highlights && formData.highlights.length > 0 && (
                  <div className="space-y-2">
                    {formData.highlights.map((item, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => updateHighlight(idx, e.target.value)}
                          placeholder="VD: Di tích quốc gia đặc biệt"
                          className="input-field flex-1"
                        />
                        <button type="button" onClick={() => removeHighlight(idx)} className="p-2 hover:bg-red-500/10 rounded-lg text-red-400 shrink-0">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sự kiện lịch sử */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-400">Sự kiện lịch sử</label>
                  <button type="button" onClick={addHistoricalEvent} className="text-xs text-primary hover:underline">+ Thêm sự kiện</button>
                </div>
                {formData.historicalEvents.length > 0 && (
                  <div className="space-y-2">
                    {formData.historicalEvents.map((evt, idx) => (
                      <div key={idx} className="flex gap-2 items-start">
                        <input
                          type="text"
                          value={evt.year}
                          onChange={(e) => updateHistoricalEvent(idx, 'year', e.target.value)}
                          placeholder="Năm"
                          className="input-field w-24 shrink-0"
                        />
                        <input
                          type="text"
                          value={evt.event}
                          onChange={(e) => updateHistoricalEvent(idx, 'event', e.target.value)}
                          placeholder="Mô tả sự kiện..."
                          className="input-field flex-1"
                        />
                        <button type="button" onClick={() => removeHistoricalEvent(idx)} className="p-2 hover:bg-red-500/10 rounded-lg text-red-400 shrink-0">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (currentDest ? 'Cập nhật' : 'Thêm mới')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Destinations;
