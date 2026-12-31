import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import {
  Plus, Compass, Trash2, Edit2, X, Loader2, MapPin
} from 'lucide-react';

function Tours() {
  const [tours, setTours] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentTour, setCurrentTour] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    stops: [] // mảng tên điểm đến
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const toursSnap = await getDocs(collection(db, 'tours'));
      setTours(toursSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const destSnap = await getDocs(collection(db, 'destinations'));
      setDestinations(destSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error('Lỗi:', error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (currentTour) {
        await updateDoc(doc(db, 'tours', currentTour.id), { ...formData, updatedAt: new Date() });
      } else {
        await addDoc(collection(db, 'tours'), { ...formData, createdAt: new Date() });
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Lỗi:', error);
      alert('Lưu tuyến du lịch thất bại. Vui lòng thử lại!');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Xác nhận xóa tuyến du lịch này?')) {
      try {
        await deleteDoc(doc(db, 'tours', id));
        setTours(prev => prev.filter(t => t.id !== id));
      } catch (error) {
        console.error('Lỗi:', error);
        alert('Xóa tuyến du lịch thất bại. Vui lòng thử lại!');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', stops: [] });
    setCurrentTour(null);
  };

  const openEdit = (tour) => {
    setCurrentTour(tour);
    setFormData({ name: tour.name || '', description: tour.description || '', stops: tour.stops || [] });
    setIsModalOpen(true);
  };

  const addStop = (destName) => {
    if (destName && !formData.stops.includes(destName)) {
      setFormData({ ...formData, stops: [...formData.stops, destName] });
    }
  };

  const removeStop = (index) => {
    setFormData({ ...formData, stops: formData.stops.filter((_, i) => i !== index) });
  };

  const moveStop = (index, direction) => {
    const newStops = [...formData.stops];
    const target = index + direction;
    if (target < 0 || target >= newStops.length) return;
    [newStops[index], newStops[target]] = [newStops[target], newStops[index]];
    setFormData({ ...formData, stops: newStops });
  };

  const getDestName = (name) => name;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý tuyến du lịch</h2>
          <p className="text-slate-400 text-sm">Tạo và quản lý các lộ trình tham quan lịch sử.</p>
        </div>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="btn-primary">
          <Plus size={20} /> Thêm tuyến
        </button>
      </div>

      {/* Danh sách tuyến */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
            <p className="text-slate-500">Đang tải...</p>
          </div>
        ) : tours.length === 0 ? (
          <div className="col-span-full py-20 text-center glass-panel">
            <Compass className="mx-auto text-slate-600 mb-2" size={48} />
            <p className="text-slate-500 text-lg">Chưa có tuyến du lịch nào</p>
          </div>
        ) : tours.map(tour => (
          <div key={tour.id} className="glass-card p-5 space-y-4 group">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">{tour.name}</h3>
                <p className="text-sm text-slate-400 mt-1 line-clamp-2">{tour.description}</p>
              </div>
              <div className="flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEdit(tour)} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => handleDelete(tour.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Lộ trình */}
            <div className="space-y-2">
              <p className="text-xs text-slate-500 uppercase font-semibold">Lộ trình ({tour.stops?.length || 0} điểm)</p>
              <div className="space-y-1.5">
                {(tour.stops || []).map((stopId, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <MapPin size={13} className="text-primary" />
                      <span>{getDestName(stopId)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="glass-panel w-full max-w-2xl my-auto relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">{currentTour ? 'Chỉnh sửa tuyến' : 'Thêm tuyến mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg"><X size={24} /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Tên tuyến</label>
                <input required type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="VD: Tuyến ATK Định Hóa" className="input-field" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Mô tả</label>
                <textarea rows="3" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="Mô tả lộ trình..." className="input-field resize-none" />
              </div>

              {/* Chọn điểm dừng */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Thêm điểm dừng</label>
                <select className="input-field" onChange={(e) => { if (e.target.value) { addStop(e.target.value); e.target.value = ''; } }}>
                  <option value="">-- Chọn điểm đến --</option>
                  {destinations.filter(d => !formData.stops.includes(d.name)).map(d => (
                    <option key={d.id} value={d.name}>{d.name} — {d.location}</option>
                  ))}
                </select>
              </div>

              {/* Danh sách điểm dừng */}
              {formData.stops.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Thứ tự lộ trình</label>
                  <div className="space-y-2">
                    {formData.stops.map((stopId, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-white/5 rounded-lg px-3 py-2">
                        <span className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">{idx + 1}</span>
                        <span className="flex-1 text-sm text-slate-300">{getDestName(stopId)}</span>
                        <button type="button" onClick={() => moveStop(idx, -1)} className="p-1 hover:bg-white/10 rounded text-slate-400 text-xs">▲</button>
                        <button type="button" onClick={() => moveStop(idx, 1)} className="p-1 hover:bg-white/10 rounded text-slate-400 text-xs">▼</button>
                        <button type="button" onClick={() => removeStop(idx)} className="p-1 hover:bg-red-500/10 rounded text-red-400"><Trash2 size={14} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Hủy</button>
                <button type="submit" disabled={loading} className="btn-primary min-w-[120px] justify-center">
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (currentTour ? 'Cập nhật' : 'Thêm mới')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tours;
