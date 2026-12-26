import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom icons
const donorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const recipientIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const vehicleIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function LiveTrackingMap({ isDonorView }) {
  // Use a fixed city location for the demo
  const startPos = [40.7128, -74.0060]; // Donor
  const endPos = [40.7282, -73.9942];   // Recipient
  
  const [currentPos, setCurrentPos] = useState(startPos);
  
  useEffect(() => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += 0.05;
      if (progress > 1) progress = 0; // loop for demo purposes
      
      const lat = startPos[0] + (endPos[0] - startPos[0]) * progress;
      const lng = startPos[1] + (endPos[1] - startPos[1]) * progress;
      
      setCurrentPos([lat, lng]);
    }, 1500);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-64 w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0 mt-4 mb-2">
      <MapContainer center={[40.72, -74.00]} zoom={13} scrollWheelZoom={false} className="h-full w-full z-0">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <Marker position={startPos} icon={donorIcon}>
          <Popup>Donor Location</Popup>
        </Marker>
        <Marker position={endPos} icon={recipientIcon}>
          <Popup>Recipient Location</Popup>
        </Marker>
        <Marker position={currentPos} icon={vehicleIcon}>
          <Popup>Food in transit!</Popup>
        </Marker>
        <Polyline positions={[startPos, endPos]} color="#10b981" dashArray="5, 10" />
      </MapContainer>
      
      {/* Overlay UI */}
      <div className="absolute top-2 left-2 z-[1000] bg-white/95 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg text-[11px] font-bold text-slate-800 border border-slate-200/50 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></div>
          Live GPS Tracking
        </div>
        <div className="text-slate-500 font-normal">Swiggy-style delivery mapping</div>
      </div>
    </div>
  );
}
