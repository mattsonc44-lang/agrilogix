import { useEffect, useRef, useMemo } from "react";

// ── Home View ─────────────────────────────────────────────────────────
// ── Leaflet mini-map with boundary polygon ────────────────────────────────────
export function FieldMapThumb({ boundary, lat, lng }) {
const divRef = useRef(null);
const mapRef = useRef(null);

const pts = useMemo(() =>
(boundary && boundary.length >= 3)
? boundary.map(p => [p[0]||p.lat||0, p[1]||p.lng||0])
: null,
[boundary]);

const hasLocation = pts || (lat && lng);

useEffect(() => {
if (!divRef.current || !hasLocation) return;
if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }

const L = window.L;
if (!L) return;

const center = pts
? [pts.reduce((s,p)=>s+p[0],0)/pts.length, pts.reduce((s,p)=>s+p[1],0)/pts.length]
: [+lat, +lng];

const map = L.map(divRef.current, {
center, zoom: 14,
zoomControl: false, attributionControl: false,
dragging: false, touchZoom: false,
scrollWheelZoom: false, doubleClickZoom: false, keyboard: false,
});
mapRef.current = map;

// ESRI World Imagery satellite tiles
L.tileLayer(
"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
{ maxZoom: 19 }
).addTo(map);

if (pts) {
const poly = L.polygon(pts, {
color: "#FFD700", weight: 2.5,
fillColor: "#FFD700", fillOpacity: 0.15,
lineJoin: "round",
}).addTo(map);
map.fitBounds(poly.getBounds(), { padding: [18, 18], animate: false });
}

return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
}, [pts, lat, lng, hasLocation]);

if (!hasLocation) {
return (
<div style={{ height:160, background:"linear-gradient(160deg,#2a5018 0%,#3d7025 45%,#6ba040 75%,#c8d880 100%)",
display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6 }}>
<div style={{ fontSize:32, opacity:0.7 }}>🗺️</div>
<div style={{ fontSize:10, color:"rgba(255,255,255,0.65)", letterSpacing:1, textTransform:"uppercase" }}>No location set</div>
</div>
);
}

return <div ref={divRef} style={{ height:160, width:"100%" }}/>;
}
