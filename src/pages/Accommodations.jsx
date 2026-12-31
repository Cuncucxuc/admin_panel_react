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
  Phone,
  DollarSign,
  Check,
  Ban,
  AlertCircle,
  ExternalLink,
  Compass,
  Map as MapIcon
} from 'lucide-react';

// Ánh xạ mã khu vực mặc định (từ dữ liệu app mobile) sang tên điểm du lịch
const LEGACY_DESTINATION_MAP = {
  tp_tn: { name: 'TP. Thái Nguyên', query: 'Thành phố Thái Nguyên, Thái Nguyên' },
  hnc: { name: 'Hồ Núi Cốc', query: 'Hồ Núi Cốc, Đại Từ, Thái Nguyên' },
  atk: { name: 'Khu di tích ATK Định Hóa', query: 'Khu di tích ATK Định Hóa, Thái Nguyên' },
  tcuong: { name: 'Đồi chè Tân Cương', query: 'Đồi chè Tân Cương, Thái Nguyên' }
};

const getAccommodationAddress = (acc) => acc.address || acc.location || '';
const getAccommodationPhone = (acc) => acc.phone || acc.contact || '';

const resolveDestinationInfo = (acc, destinations) => {
  const destId = acc.destinationId;
  if (!destId) return null;

  const matchedDoc = destinations.find((d) => d.id === destId);
  if (matchedDoc) {
    return {
      id: matchedDoc.id,
      name: matchedDoc.name,
      query: `${matchedDoc.name}, ${matchedDoc.location || 'Thái Nguyên'}`
    };
  }

  if (LEGACY_DESTINATION_MAP[destId]) {
    return {
      id: destId,
      ...LEGACY_DESTINATION_MAP[destId]
    };
  }

  return { id: destId, name: destId, query: `${destId}, Thái Nguyên` };
};

const getMapEmbedUrl = (acc, destInfo) => {
  const hasCoords = acc.latitude !== undefined && acc.latitude !== '' && acc.longitude !== undefined && acc.longitude !== '';
  if (hasCoords) {
    return `https://maps.google.com/maps?q=${acc.latitude},${acc.longitude}&hl=vi&z=15&output=embed`;
  }
  const address = getAccommodationAddress(acc);
  const query = address ? `${acc.name}, ${address}` : (destInfo?.query || `${acc.name}, Thái Nguyên`);
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&hl=vi&z=15&output=embed`;
};

const getGoogleMapsLink = (acc, destInfo) => {
  const hasCoords = acc.latitude !== undefined && acc.latitude !== '' && acc.longitude !== undefined && acc.longitude !== '';
  if (hasCoords) {
    return `https://www.google.com/maps/search/?api=1&query=${acc.latitude},${acc.longitude}`;
  }
  const address = getAccommodationAddress(acc);
  const query = address ? `${acc.name}, ${address}` : (destInfo?.query || `${acc.name}, Thái Nguyên`);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

const getDestinationMapLink = (destInfo) => {
  if (!destInfo) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destInfo.query)}`;
};

const AccDetailModal = ({ acc, destInfo, onClose, onDelete, onEdit, onToggleApprove }) => {
  if (!acc) return null;
  const address = getAccommodationAddress(acc);
  const phone = getAccommodationPhone(acc);
  const embedUrl = getMapEmbedUrl(acc, destInfo);
  const mapsLink = getGoogleMapsLink(acc, destInfo);
  const destMapsLink = getDestinationMapLink(destInfo);

  return (
    <div style={{position:'fixed', inset:0, zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:'1rem'}}>
      <div style={{position:'absolute', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)'}} onClick={onClose} />
      <div className="glass-panel w-full max-w-2xl relative animate-fade-in overflow-y-auto" style={{zIndex:10000, maxHeight:'90vh'}}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h3 className="text-lg font-bold">Chi tiết nơi nghỉ ngơi</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg">
            <X size={20} />
          </button>
        </div>

        {/* Ảnh */}
        <div className="h-52 overflow-hidden bg-white/5 flex items-center justify-center">
          {acc.imageUrl ? (
            <img src={acc.imageUrl} alt={acc.name} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon size={48} className="text-slate-600" />
          )}
        </div>

        {/* Nội dung */}
        <div className="p-5 space-y-4">
          <div className="flex justify-between items-start gap-3">
            <div>
              <h4 className="text-xl font-bold text-white">{acc.name}</h4>
              {destInfo && (
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/20">
                    <Compass size={12} />
                    Gần điểm du lịch: {destInfo.name}
                  </span>
                </div>
              )}
            </div>
            <span className={`px-2.5 py-1 text-xs font-bold rounded-full shrink-0 ${
              acc.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
            }`}>
              {acc.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5 text-slate-300 text-sm">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-primary shrink-0" />
              <span>{address || 'Chưa cập nhật địa chỉ'}</span>
            </div>
            {phone && (
              <div className="flex items-center gap-2">
                <Phone size={16} className="text-secondary shrink-0" />
                <span>{phone}</span>
              </div>
            )}
            {acc.price && (
              <div className="flex items-center gap-2">
                <DollarSign size={16} className="text-accent shrink-0" />
                <span>{acc.price}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-accent font-bold">
              <Star size={16} fill="currentColor" className="shrink-0" />
              <span>{acc.rating || '4.5'}</span>
            </div>
          </div>

          {acc.description && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Mô tả</p>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{acc.description}</p>
            </div>
          )}

          {/* Bản đồ vị trí */}
          <div className="space-y-2 pt-2 border-t border-white/5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400 font-semibold uppercase flex items-center gap-1.5">
                <MapIcon size={14} className="text-primary" />
                Bản đồ vị trí {acc.latitude && acc.longitude ? `(${acc.latitude}, ${acc.longitude})` : ''}
              </p>
              <div className="flex items-center gap-2">
                {destMapsLink && (
                  <a
                    href={destMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-secondary hover:underline"
                  >
                    <Compass size={12} />
                    Map điểm du lịch
                  </a>
                )}
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <ExternalLink size={12} />
                  Mở Google Maps
                </a>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5">
              <iframe
                src={embedUrl}
                width="100%"
                height="240"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={`Bản đồ ${acc.name}`}
              />
            </div>
          </div>

          {/* Nút hành động */}
          <div className="flex flex-col gap-2 pt-4 border-t border-white/5">
            <div className="flex gap-2">
              <button
                onClick={() => { onEdit(acc); onClose(); }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors font-medium text-sm"
              >
                <Edit2 size={15} />
                Chỉnh sửa
              </button>
              <button
                onClick={() => { onToggleApprove(acc); onClose(); }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl transition-colors font-medium text-sm ${
                  acc.status === 'approved' 
                    ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20' 
                    : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                }`}
              >
                {acc.status === 'approved' ? (
                  <>
                    <Ban size={15} /> Bỏ duyệt
                  </>
                ) : (
                  <>
                    <Check size={15} /> Duyệt ngay
                  </>
                )}
              </button>
            </div>
            <button
              onClick={() => { onDelete(acc.id); onClose(); }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors font-medium text-sm"
            >
              <Trash2 size={15} />
              Xóa nơi nghỉ ngơi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function Accommodations() {
  const [accommodations, setAccommodations] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentAcc, setCurrentAcc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('Tất cả');
  const [detailAcc, setDetailAcc] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    description: '',
    price: '',
    phone: '',
    destinationId: '',
    latitude: '',
    longitude: '',
    imageUrl: '',
    imageUrls: [],
    rating: 4.5,
    status: 'approved'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [accSnap, destSnap] = await Promise.all([
        getDocs(collection(db, "accommodations")),
        getDocs(collection(db, "destinations"))
      ]);
      setAccommodations(accSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      setDestinations(destSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu nhà nghỉ:", error);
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
      const newUrls = [...(formData.imageUrls || (formData.imageUrl ? [formData.imageUrl] : [])), ...uploadedUrls];
      setFormData({ ...formData, imageUrls: newUrls, imageUrl: newUrls[0] || '' });
    } catch (error) {
      console.error("Lỗi upload ảnh:", error);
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
      const parsedLat = formData.latitude !== '' && formData.latitude !== null ? parseFloat(formData.latitude) : null;
      const parsedLng = formData.longitude !== '' && formData.longitude !== null ? parseFloat(formData.longitude) : null;

      const dataToSave = {
        name: formData.name,
        address: formData.address,
        location: formData.address,
        description: formData.description,
        price: formData.price,
        phone: formData.phone,
        contact: formData.phone,
        destinationId: formData.destinationId || '',
        imageUrl: formData.imageUrl || formData.imageUrls?.[0] || '',
        imageUrls: (formData.imageUrls || []).filter(Boolean),
        rating: Number.isNaN(parsedRating) ? 4.5 : Math.min(5, Math.max(1, parsedRating)),
        status: formData.status
      };

      if (parsedLat !== null && !Number.isNaN(parsedLat)) {
        dataToSave.latitude = parsedLat;
      }
      if (parsedLng !== null && !Number.isNaN(parsedLng)) {
        dataToSave.longitude = parsedLng;
      }

      if (currentAcc) {
        await updateDoc(doc(db, "accommodations", currentAcc.id), dataToSave);
      } else {
        await addDoc(collection(db, "accommodations"), {
          ...dataToSave,
          createdAt: new Date()
        });
      }
      setIsModalOpen(false);
      fetchData();
      resetForm();
    } catch (error) {
      console.error("Lỗi khi lưu nhà nghỉ:", error);
      alert("Lưu nơi nghỉ ngơi thất bại. Vui lòng thử lại!");
    }
    setLoading(false);
  };

  const toggleApproveStatus = async (acc) => {
    try {
      const newStatus = acc.status === 'approved' ? 'pending' : 'approved';
      await updateDoc(doc(db, "accommodations", acc.id), { status: newStatus });
      setAccommodations(prev => prev.map(item => item.id === acc.id ? { ...item, status: newStatus } : item));
      if (detailAcc && detailAcc.id === acc.id) {
        setDetailAcc(prev => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error("Lỗi khi duyệt nhà nghỉ:", error);
      alert("Cập nhật trạng thái thất bại. Vui lòng thử lại!");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Xác nhận xóa nơi nghỉ ngơi này?")) {
      try {
        await deleteDoc(doc(db, "accommodations", id));
        setAccommodations(prev => prev.filter(d => d.id !== id));
        setDetailAcc(null);
      } catch (error) {
        console.error("Lỗi khi xóa nhà nghỉ:", error);
        alert("Xóa nơi nghỉ ngơi thất bại. Vui lòng thử lại!");
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      description: '',
      price: '',
      phone: '',
      destinationId: '',
      latitude: '',
      longitude: '',
      imageUrl: '',
      imageUrls: [],
      rating: 4.5,
      status: 'approved'
    });
    setCurrentAcc(null);
  };

  const openEditModal = (acc) => {
    setCurrentAcc(acc);
    setFormData({
      name: acc.name || '',
      address: getAccommodationAddress(acc),
      description: acc.description || '',
      price: acc.price || '',
      phone: getAccommodationPhone(acc),
      destinationId: acc.destinationId || '',
      latitude: acc.latitude ?? '',
      longitude: acc.longitude ?? '',
      imageUrl: acc.imageUrl || '',
      imageUrls: acc.imageUrls || (acc.imageUrl ? [acc.imageUrl] : []),
      rating: acc.rating ?? 4.5,
      status: acc.status || 'approved'
    });
    setIsModalOpen(true);
  };

  const filteredAccommodations = accommodations.filter((acc) => {
    const address = getAccommodationAddress(acc);
    const destInfo = resolveDestinationInfo(acc, destinations);
    const q = searchText.toLowerCase();
    const matchSearch =
      acc.name?.toLowerCase().includes(q) ||
      address.toLowerCase().includes(q) ||
      destInfo?.name?.toLowerCase().includes(q);
    const matchStatus = 
      selectedStatus === 'Tất cả' ||
      (selectedStatus === 'Chờ duyệt' && acc.status !== 'approved') ||
      (selectedStatus === 'Đã duyệt' && acc.status === 'approved');
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Quản lý nơi nghỉ ngơi</h2>
          <p className="text-slate-400 text-sm">Duyệt, thêm, sửa hoặc xem bản đồ các địa điểm lưu trú theo điểm du lịch.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="btn-primary"
        >
          <Plus size={20} />
          Thêm nơi nghỉ ngơi
        </button>
      </div>

      {/* Filters & Search */}
      <div className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo tên nơi nghỉ, địa chỉ hoặc điểm du lịch..." 
            className="input-field pl-10"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <select
            className="input-field md:w-40"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option>Tất cả</option>
            <option>Chờ duyệt</option>
            <option>Đã duyệt</option>
          </select>
        </div>
      </div>

      {/* Accommodations Table */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-xs sm:text-sm uppercase tracking-wider">
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Tên nơi nghỉ</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Địa chỉ / Liên hệ</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Điểm du lịch & Bản đồ</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Mức giá</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold">Trạng thái</th>
                <th className="px-3 py-3 sm:px-6 sm:py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && accommodations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-3 py-8 sm:px-6 sm:py-12 text-center">
                    <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
                    <p className="text-slate-500">Đang tải danh sách nơi nghỉ ngơi...</p>
                  </td>
                </tr>
              ) : filteredAccommodations.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-3 py-8 sm:px-6 sm:py-12 text-center">
                    <AlertCircle className="mx-auto text-slate-600 mb-2" size={48} />
                    <p className="text-slate-500">Không tìm thấy nơi nghỉ ngơi nào</p>
                  </td>
                </tr>
              ) : filteredAccommodations.map((acc) => {
                const address = getAccommodationAddress(acc);
                const phone = getAccommodationPhone(acc);
                const destInfo = resolveDestinationInfo(acc, destinations);
                const mapsLink = getGoogleMapsLink(acc, destInfo);

                return (
                  <tr key={acc.id} className="hover:bg-white/[0.04] transition-colors group cursor-pointer" onClick={() => setDetailAcc(acc)}>
                    <td className="px-3 py-3 sm:px-6 sm:py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white/5 overflow-hidden flex-shrink-0">
                          {acc.imageUrl ? (
                            <img src={acc.imageUrl} alt={acc.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon size={18} className="text-slate-600" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm sm:text-base">{acc.name}</p>
                          <div className="flex items-center gap-1 mt-0.5 text-accent text-[11px] sm:text-xs font-semibold">
                            <Star size={11} fill="currentColor" />
                            <span>{acc.rating || '4.5'}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 sm:px-6 sm:py-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-300 text-xs sm:text-sm">
                          <MapPin size={13} className="shrink-0 text-primary" />
                          <span className="line-clamp-1">{address || 'Chưa cập nhật'}</span>
                        </div>
                        {phone && (
                          <div className="flex items-center gap-1.5 text-slate-400 text-xs sm:text-sm">
                            <Phone size={13} className="shrink-0 text-secondary" />
                            <span>{phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 sm:px-6 sm:py-4">
                      <div className="flex flex-col gap-1.5 items-start">
                        {destInfo && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 text-primary border border-primary/20 whitespace-nowrap">
                            <Compass size={11} />
                            {destInfo.name}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setDetailAcc(acc); }}
                            className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-primary transition-colors"
                            title="Xem bản đồ nhúng"
                          >
                            <MapIcon size={12} className="text-primary" />
                            <span>Xem bản đồ</span>
                          </button>
                          <a
                            href={mapsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-secondary transition-colors"
                            title="Mở trên Google Maps"
                          >
                            <ExternalLink size={12} />
                            <span>Maps</span>
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-slate-300 font-medium whitespace-nowrap">
                      {acc.price ? (
                        <span className="flex items-center gap-0.5 text-emerald-400">
                          <DollarSign size={13} />
                          {acc.price}
                        </span>
                      ) : (
                        <span className="text-slate-500">Chưa cập nhật</span>
                      )}
                    </td>
                    <td className="px-3 py-3 sm:px-6 sm:py-4">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleApproveStatus(acc); }}
                        className={`px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-semibold rounded-full hover:brightness-110 active:scale-95 transition-all whitespace-nowrap ${
                          acc.status === 'approved' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                        title={acc.status === 'approved' ? 'Click để bỏ duyệt' : 'Click để duyệt'}
                      >
                        {acc.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}
                      </button>
                    </td>
                    <td className="px-3 py-3 sm:px-6 sm:py-4 text-right">
                      <div className="flex items-center justify-end gap-1 sm:gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => { e.stopPropagation(); openEditModal(acc); }}
                          className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                          title="Chỉnh sửa"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(acc.id); }}
                          className="p-1.5 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-400 transition-all"
                          title="Xóa"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal chi tiết + Bản đồ */}
      {detailAcc && (
        <AccDetailModal
          acc={detailAcc}
          destInfo={resolveDestinationInfo(detailAcc, destinations)}
          onClose={() => setDetailAcc(null)}
          onDelete={handleDelete}
          onEdit={openEditModal}
          onToggleApprove={toggleApproveStatus}
        />
      )}

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="glass-panel w-full max-w-2xl my-auto relative z-10 animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h3 className="text-xl font-bold">{currentAcc ? 'Chỉnh sửa thông tin nơi nghỉ' : 'Thêm nơi nghỉ ngơi mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Tên nơi nghỉ</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="VD: Khách sạn Mường Thanh" 
                    className="input-field" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Địa chỉ / Vị trí</label>
                  <input 
                    required
                    type="text" 
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    placeholder="VD: Hoàng Văn Thụ, TP. Thái Nguyên" 
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Điểm du lịch tương ứng</label>
                  <select
                    value={formData.destinationId}
                    onChange={(e) => setFormData({...formData, destinationId: e.target.value})}
                    className="input-field"
                  >
                    <option value="">-- Chọn điểm du lịch --</option>
                    <optgroup label="Khu vực phổ biến">
                      {Object.entries(LEGACY_DESTINATION_MAP).map(([key, info]) => (
                        <option key={key} value={key}>{info.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Danh sách điểm đến">
                      {destinations.map((dest) => (
                        <option key={dest.id} value={dest.id}>{dest.name}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Số điện thoại liên hệ</label>
                  <input 
                    type="text" 
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="VD: 0912 345 678" 
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Mức giá / Khoảng giá</label>
                  <input 
                    type="text" 
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    placeholder="VD: 300.000đ - 600.000đ" 
                    className="input-field" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Vĩ độ (Latitude)</label>
                  <input 
                    type="number" 
                    step="any"
                    value={formData.latitude}
                    onChange={(e) => setFormData({...formData, latitude: e.target.value})}
                    placeholder="VD: 21.5932" 
                    className="input-field" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Kinh độ (Longitude)</label>
                  <input 
                    type="number" 
                    step="any"
                    value={formData.longitude}
                    onChange={(e) => setFormData({...formData, longitude: e.target.value})}
                    placeholder="VD: 105.8425" 
                    className="input-field" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Mô tả chi tiết</label>
                <textarea 
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Nhập tiện nghi, mô tả phòng ốc, dịch vụ đi kèm..." 
                  className="input-field resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Trạng thái duyệt</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="input-field"
                  >
                    <option value="approved">Đã duyệt (Hiển thị ngay)</option>
                    <option value="pending">Chờ duyệt</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400">Hình ảnh</label>
                <div className="flex flex-col gap-4">
                  {/* Grid ảnh preview */}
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
                            <span className="absolute top-1 left-1 text-[10px] bg-primary px-1.5 py-0.5 rounded font-bold text-white">Chính</span>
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
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (currentAcc ? 'Cập nhật' : 'Thêm mới')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Accommodations;
