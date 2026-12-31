import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { MapPin, Loader2, Star, ExternalLink, Hotel, Compass, Phone } from 'lucide-react';

const LEGACY_DESTINATION_NAMES = {
  tp_tn: 'TP. Thái Nguyên',
  hnc: 'Hồ Núi Cốc',
  atk: 'Khu di tích ATK Định Hóa',
  tcuong: 'Đồi chè Tân Cương'
};

function MapView() {
  const [destinations, setDestinations] = useState([]);
  const [accommodations, setAccommodations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('accommodations'); // 'accommodations' | 'destinations'
  const [selected, setSelected] = useState(null); // { type: 'destination' | 'accommodation', data }

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [destSnap, accSnap] = await Promise.all([
        getDocs(collection(db, 'destinations')),
        getDocs(collection(db, 'accommodations'))
      ]);
      const destList = destSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const accList = accSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDestinations(destList);
      setAccommodations(accList);
      if (accList.length > 0) {
        setSelected({ type: 'accommodation', data: accList[0] });
      } else if (destList.length > 0) {
        setSelected({ type: 'destination', data: destList[0] });
      }
    } catch (error) {
      console.error('Lỗi:', error);
    }
    setLoading(false);
  };

  const getDestinationLabel = (destId) => {
    if (!destId) return 'Khác';
    const found = destinations.find(d => d.id === destId);
    if (found) return found.name;
    return LEGACY_DESTINATION_NAMES[destId] || destId;
  };

  // Nhóm điểm du lịch theo vị trí
  const groupedDestinations = destinations.reduce((acc, dest) => {
    const loc = dest.location || 'Khác';
    if (!acc[loc]) acc[loc] = [];
    acc[loc].push(dest);
    return acc;
  }, {});

  // Nhóm nơi nghỉ ngơi theo điểm du lịch tương ứng
  const groupedAccommodations = accommodations.reduce((acc, item) => {
    const groupName = getDestinationLabel(item.destinationId);
    if (!acc[groupName]) acc[groupName] = [];
    acc[groupName].push(item);
    return acc;
  }, {});

  const getIframeSrc = () => {
    if (!selected) {
      return 'https://maps.google.com/maps?q=Th%C3%A1i+Nguy%C3%AAn,+Vi%E1%BB%87t+Nam&hl=vi&z=11&output=embed';
    }
    const item = selected.data;
    if (item.latitude && item.longitude) {
      return `https://maps.google.com/maps?q=${item.latitude},${item.longitude}&hl=vi&z=15&output=embed`;
    }
    const loc = item.address || item.location || 'Thái Nguyên';
    return `https://maps.google.com/maps?q=${encodeURIComponent(`${item.name}, ${loc}`)}&hl=vi&z=15&output=embed`;
  };

  const getExternalMapUrl = (item) => {
    if (item.latitude && item.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`;
    }
    const loc = item.address || item.location || 'Thái Nguyên';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name} ${loc}`)}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Bản đồ điểm đến & nơi nghỉ ngơi</h2>
          <p className="text-slate-400 text-sm">Chọn địa điểm du lịch hoặc nơi nghỉ ngơi để xem vị trí trực tiếp trên bản đồ.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('accommodations')}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
              activeTab === 'accommodations'
                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            <Hotel size={16} />
            Nơi nghỉ ngơi ({accommodations.length})
          </button>
          <button
            onClick={() => setActiveTab('destinations')}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
              activeTab === 'destinations'
                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            <Compass size={16} />
            Điểm du lịch ({destinations.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
          <p className="text-slate-500">Đang tải...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bản đồ embed động theo địa điểm đang chọn */}
          <div className="lg:col-span-2 glass-panel overflow-hidden rounded-2xl">
            <iframe
              key={selected ? `${selected.type}-${selected.data.id}` : 'default'}
              src={getIframeSrc()}
              width="100%"
              height="520"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Bản đồ Thái Nguyên"
            />
          </div>

          {/* Danh sách bên phải */}
          <div className="space-y-4 max-h-[520px] overflow-y-auto pr-2">
            <div className="glass-panel p-4">
              {activeTab === 'accommodations' ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <Hotel size={18} className="text-primary" />
                    <h3 className="font-bold text-white">Nơi nghỉ theo điểm du lịch ({accommodations.length})</h3>
                  </div>
                  <div className="space-y-4">
                    {Object.entries(groupedAccommodations).map(([groupName, items]) => (
                      <div key={groupName}>
                        <p className="text-xs text-primary uppercase font-semibold mb-2 flex items-center gap-1">
                          <Compass size={12} />
                          {groupName} ({items.length})
                        </p>
                        <div className="space-y-1.5">
                          {items.map(acc => (
                            <div
                              key={acc.id}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all ${
                                selected?.type === 'accommodation' && selected?.data?.id === acc.id
                                  ? 'bg-primary/20 border border-primary/30'
                                  : 'hover:bg-white/5'
                              }`}
                              onClick={() => setSelected({ type: 'accommodation', data: acc })}
                            >
                              <div className="min-w-0 pr-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-secondary shrink-0" />
                                  <span className="text-sm text-slate-200 line-clamp-1 font-medium">{acc.name}</span>
                                </div>
                                <p className="text-[11px] text-slate-500 line-clamp-1 pl-4">{acc.address || acc.location || ''}</p>
                              </div>
                              <div className="flex items-center gap-1 text-accent text-xs shrink-0">
                                <Star size={10} fill="currentColor" />
                                {acc.rating || '4.5'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin size={18} className="text-primary" />
                    <h3 className="font-bold text-white">Tổng: {destinations.length} điểm đến</h3>
                  </div>
                  <div className="space-y-4">
                    {Object.entries(groupedDestinations).map(([location, dests]) => (
                      <div key={location}>
                        <p className="text-xs text-slate-500 uppercase font-semibold mb-2">{location} ({dests.length})</p>
                        <div className="space-y-1.5">
                          {dests.map(dest => (
                            <div
                              key={dest.id}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all ${
                                selected?.type === 'destination' && selected?.data?.id === dest.id
                                  ? 'bg-primary/20 border border-primary/30'
                                  : 'hover:bg-white/5'
                              }`}
                              onClick={() => setSelected({ type: 'destination', data: dest })}
                            >
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                                <span className="text-sm text-slate-300 line-clamp-1">{dest.name}</span>
                              </div>
                              <div className="flex items-center gap-1 text-accent text-xs shrink-0">
                                <Star size={10} fill="currentColor" />
                                {dest.rating}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chi tiết điểm đang chọn */}
      {selected && (
        <div className="glass-panel p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {selected.data.imageUrl && (
                <img src={selected.data.imageUrl} alt={selected.data.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-white text-lg">{selected.data.name}</h3>
                  {selected.type === 'accommodation' && selected.data.destinationId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary">
                      <Compass size={12} />
                      {getDestinationLabel(selected.data.destinationId)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-400">
                  {selected.data.address || selected.data.location || 'Thái Nguyên'}
                  {selected.data.category ? ` • ${selected.data.category}` : ''}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-1">
                  <div className="flex items-center gap-1 text-accent">
                    <Star size={14} fill="currentColor" />
                    <span className="text-sm font-bold">{selected.data.rating || '4.5'}</span>
                  </div>
                  {(selected.data.phone || selected.data.contact) && (
                    <div className="flex items-center gap-1 text-slate-400 text-sm">
                      <Phone size={13} className="text-secondary" />
                      <span>{selected.data.phone || selected.data.contact}</span>
                    </div>
                  )}
                  {selected.data.latitude && selected.data.longitude && (
                    <span className="text-xs text-slate-500">
                      Tọa độ: {selected.data.latitude}, {selected.data.longitude}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <a
              href={getExternalMapUrl(selected.data)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary text-sm shrink-0 w-fit"
            >
              <ExternalLink size={14} /> Xem trên Google Maps
            </a>
          </div>
          {selected.data.description && (
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">{selected.data.description}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default MapView;
