import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ShieldCheck } from 'lucide-react';

// Fix Leaflet's default marker icon broken by Vite's asset pipeline
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom blue pin for user's pincode location
const userIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:14px; height:14px;
    background:#3a5cff;
    border:3px solid white;
    border-radius:50%;
    box-shadow:0 2px 8px rgba(58,92,255,0.4);
  "></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

// Custom green pin for government NGOs, orange for others
const makeNgoIcon = (isGovt) => L.divIcon({
  className: '',
  html: `<div style="
    width:28px; height:28px;
    background:${isGovt ? '#2f9368' : '#f59e0b'};
    border:3px solid white;
    border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    box-shadow:0 2px 8px rgba(0,0,0,0.2);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -30],
});

// Auto-fit map bounds to all markers
function FitBounds({ userCoords, ngos }) {
  const map = useMap();
  useEffect(() => {
    if (!userCoords) return;
    const points = [
      [userCoords.lat, userCoords.lng],
      ...ngos.map(n => [n.location.coordinates[1], n.location.coordinates[0]]),
    ];
    if (points.length === 1) {
      map.setView(points[0], 13);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
    }
  }, [userCoords, ngos, map]);
  return null;
}

export default function NGOMap({ ngos, userCoords }) {
  if (!userCoords) return null;

  const defaultCenter = [userCoords.lat, userCoords.lng];

  return (
    <div className="rounded-xl overflow-hidden border border-neutral-200 shadow-soft mt-5">
      {/* Legend */}
      <div className="flex items-center gap-5 px-4 py-2.5 bg-neutral-50 border-b border-neutral-200 text-xs text-neutral-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-primary-500 inline-block" /> Your location
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-sage-500 inline-block" /> Government legal aid
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" /> NGO / private
        </span>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        style={{ height: '380px', width: '100%' }}
        scrollWheelZoom={false}
      >
        {/* Free OpenStreetMap tiles — no API key */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 5 km radius circle around user */}
        <Circle
          center={defaultCenter}
          radius={5000}
          pathOptions={{ color: '#3a5cff', fillColor: '#3a5cff', fillOpacity: 0.05, weight: 1.5, dashArray: '6 4' }}
        />

        {/* User location marker */}
        <Marker position={defaultCenter} icon={userIcon}>
          <Popup>
            <div className="text-sm font-semibold text-neutral-700">Your location</div>
          </Popup>
        </Marker>

        {/* NGO markers */}
        {ngos.map((ngo, i) => {
          const [lng, lat] = ngo.location.coordinates;
          return (
            <Marker key={i} position={[lat, lng]} icon={makeNgoIcon(ngo.isGovernment)}>
              <Popup maxWidth={260}>
                <div className="text-sm space-y-1 py-0.5">
                  <p className="font-semibold text-neutral-900 leading-snug">{ngo.name}</p>
                  {ngo.isGovernment && (
                    <p className="text-xs text-sage-500 font-medium flex items-center gap-1">
                      ✓ Government Legal Services
                    </p>
                  )}
                  <p className="text-xs text-neutral-500 leading-snug">{ngo.address}</p>
                  <a
                    href={`tel:${ngo.phone}`}
                    className="inline-block text-xs font-bold text-primary-600 hover:underline mt-1"
                  >
                    📞 {ngo.phone}
                  </a>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {ngo.specialisations?.map(s => (
                      <span key={s} className="px-1.5 py-0.5 bg-neutral-100 text-neutral-600 rounded text-xs">{s}</span>
                    ))}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        <FitBounds userCoords={userCoords} ngos={ngos} />
      </MapContainer>
    </div>
  );
}
