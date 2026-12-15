// Overview tab showing plant metadata, live current output, and a Leaflet map
import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import Icon from './Icons.jsx';
import StatusBadge from './StatusBadge.jsx';

const defaultMarkerIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const WS_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/$/, '')
  .replace(/^http/, 'ws');

export default function PlantOverviewTab({ plant }) {
  const [liveOutput, setLiveOutput] = useState(Number(plant.current_output_mw ?? 0));
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    setLiveOutput(Number(plant.current_output_mw ?? 0));
  }, [plant.id, plant.current_output_mw]);

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'power_updates') {
          const updated = msg.plants.find((p) => p.id === plant.id);
          if (updated) setLiveOutput(updated.current_output_mw);
        }
      } catch {
        // Ignore malformed messages
      }
    };
    return () => ws.close();
  }, [plant.id]);

  const lat = plant.latitude !== null ? Number(plant.latitude) : null;
  const lng = plant.longitude !== null ? Number(plant.longitude) : null;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-5">Plant Information</h2>
        <dl className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Plant ID:</dt>
            <dd className="font-medium text-slate-900">{plant.plant_code}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Status:</dt>
            <dd>
              <StatusBadge status={plant.status} />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Installed Capacity:</dt>
            <dd className="font-medium text-slate-900">{Number(plant.capacity_mw)} MWp</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Commissioned On:</dt>
            <dd className="font-medium text-slate-900">
              {plant.commissioned_on?.slice(0, 10) || 'Pending'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Current Power Output</h2>
          {connected && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
        </div>
        <div className="my-6 text-center">
          <div className="inline-flex items-center justify-center text-indigo-600 mb-2">
            <Icon name="energy" className="w-8 h-8" />
          </div>
          <p className="text-4xl font-bold text-indigo-600">{liveOutput} MW</p>
        </div>
        <p className="text-xs text-slate-500">Real-time generation data</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Location</h2>
        {hasCoords ? (
          <MapContainer
            key={plant.id}
            center={[lat, lng]}
            zoom={7}
            scrollWheelZoom={false}
            className="h-44 w-full rounded-lg z-0 border border-slate-200"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[lat, lng]} icon={defaultMarkerIcon}>
              <Popup>{plant.name}</Popup>
            </Marker>
          </MapContainer>
        ) : (
          <div className="h-44 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-sm text-slate-500">
            No coordinates recorded
          </div>
        )}
        <div className="mt-3 flex items-center gap-1.5 text-sm text-slate-600">
          <Icon name="sites" className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{plant.location}</span>
        </div>
      </div>
    </div>
  );
}
