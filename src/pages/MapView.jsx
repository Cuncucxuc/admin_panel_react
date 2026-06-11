import { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { MapPin, Loader2, Star, ExternalLink } from 'lucide-react';

function MapView() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'destinations'));
      setDestinations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error('Lỗi:', error);
    }
    setLoading(false);
  };

  // Nhóm theo vị trí
  const grouped = destinations.reduce((acc, dest) => {
    const loc = dest.location || 'Khác';
    if (!acc[loc]) acc[loc] = [];
    acc[loc].push(dest);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white">Bản đồ điểm đến</h2>
        <p className="text-slate-400 text-sm">Tổng quan vị trí các điểm du lịch lịch sử.</p>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <Loader2 className="animate-spin mx-auto text-primary mb-2" size={32} />
          <p className="text-slate-500">Đang tải...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bản đồ embed */}
          <div className="lg:col-span-2 glass-panel overflow-hidden rounded-2xl">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d237000!2d105.8!3d21.6!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1svi!2svn!4v1700000000000!5m2!1svi!2svn"
              width="100%"
              height="500"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Bản đồ Thái Nguyên"
            />
          </div>

          {/* Danh sách theo vùng */}
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            <div className="glass-panel p-4">
              <div className="flex items-center gap-2 mb-3">
                <MapPin size={18} className="text-primary" />
                <h3 className="font-bold text-white">Tổng: {destinations.length} điểm đến</h3>
              </div>
              <div className="space-y-4">
                {Object.entries(grouped).map(([location, dests]) => (
                  <div key={location}>
                    <p className="text-xs text-slate-500 uppercase font-semibold mb-2">{location} ({dests.length})</p>
                    <div className="space-y-1.5">
                      {dests.map(dest => (
                        <div
                          key={dest.id}
                          className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all ${selected?.id === dest.id ? 'bg-primary/20 border border-primary/30' : 'hover:bg-white/5'}`}
                          onClick={() => setSelected(dest)}
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                            <span className="text-sm text-slate-300 line-clamp-1">{dest.name}</span>
                          </div>
                          <div className="flex items-center gap-1 text-accent text-xs">
                            <Star size={10} fill="currentColor" />
                            {dest.rating}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chi tiết điểm đã chọn */}
      {selected && (
        <div className="glass-panel p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              {selected.imageUrl && (
                <img src={selected.imageUrl} alt={selected.name} className="w-16 h-16 rounded-xl object-cover" />
              )}
              <div>
                <h3 className="font-bold text-white text-lg">{selected.name}</h3>
                <p className="text-sm text-slate-400">{selected.location} • {selected.category}</p>
                <div className="flex items-center gap-1 text-accent mt-1">
                  <Star size={14} fill="currentColor" />
                  <span className="text-sm font-bold">{selected.rating}</span>
                </div>
              </div>
            </div>
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(selected.name + ' ' + selected.location)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary text-sm"
            >
              <ExternalLink size={14} /> Xem trên Maps
            </a>
          </div>
          {selected.description && (
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">{selected.description}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default MapView;
