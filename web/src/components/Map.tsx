import React, { useEffect, useState } from 'react';
import { Box, Typography, CircularProgress, Paper } from '@mui/material';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { LiveLocation } from '../types';

interface MapProps {
  center?: [number, number];
  zoom?: number;
  markers?: LiveLocation[];
  showMyLocation?: boolean;
  height?: string | number;
  riskZones?: { lat: number; lng: number; radius: number; risk: number }[];
}

const createIcon = (color: string, size = 30) =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};
      border-radius:50%;
      border:3px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,0.4);
      display:flex;align-items:center;justify-content:center;
    "><div style="width:8px;height:8px;background:white;border-radius:50%;"/></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const MyLocationMarker: React.FC = () => {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const map = useMap();

  useEffect(() => {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const newPos: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setPosition(newPos);
        map.flyTo(newPos, map.getZoom(), { duration: 1 });
      },
      () => {},
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [map]);

  if (!position) return null;

  return (
    <>
      <Marker
        position={position}
        icon={createIcon('#1e88e5', 36)}
      >
        <Popup>
          <Typography variant="body2" fontWeight={600}>Your Location</Typography>
          <Typography variant="caption">
            {position[0].toFixed(6)}, {position[1].toFixed(6)}
          </Typography>
        </Popup>
      </Marker>
      <Circle
        center={position}
        radius={50}
        pathOptions={{ color: '#1e88e5', fillColor: '#1e88e5', fillOpacity: 0.1 }}
      />
    </>
  );
};

const Map: React.FC<MapProps> = ({
  center = [37.7749, -122.4194],
  zoom = 13,
  markers = [],
  showMyLocation = true,
  height = 400,
  riskZones = [],
}) => {
  return (
    <Paper sx={{ overflow: 'hidden', borderRadius: 2, border: '1px solid #1e3048' }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height, width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {showMyLocation && <MyLocationMarker />}
        {markers.map((loc) => (
          <Marker
            key={loc.userId}
            position={[loc.latitude, loc.longitude]}
            icon={createIcon(
              loc.status === 'emergency' ? '#f44336' :
              loc.status === 'driving' ? '#4caf50' : '#ff9800'
            )}
          >
            <Popup>
              <Typography variant="body2" fontWeight={600}>{loc.userName}</Typography>
              <Typography variant="caption">
                Speed: {(loc.speed * 0.621371).toFixed(1)} mph | Status: {loc.status}
              </Typography>
            </Popup>
          </Marker>
        ))}
        {riskZones.map((zone, i) => (
          <Circle
            key={i}
            center={[zone.lat, zone.lng]}
            radius={zone.radius}
            pathOptions={{
              color: zone.risk > 75 ? '#f44336' : zone.risk > 50 ? '#ff9800' : '#4caf50',
              fillColor: zone.risk > 75 ? '#f44336' : zone.risk > 50 ? '#ff9800' : '#4caf50',
              fillOpacity: 0.15,
              weight: 1,
            }}
          />
        ))}
      </MapContainer>
    </Paper>
  );
};

export default Map;
