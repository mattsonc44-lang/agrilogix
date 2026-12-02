import { useState, useEffect, useRef } from "react";
import { T, mkBtn } from "../theme.js";

// ╔═══════════════════════════════════════════════════════════╗
// ║ LEAFLET MAP — satellite tiles + draggable boundary ║
// ╚═══════════════════════════════════════════════════════════╝
export function FieldMap({boundary=[],onBoundaryChange,height=350,readOnly=false}){
const mapDivRef = useRef(null);
const L = useRef(null);
const mapInst = useRef(null);
const polyInst = useRef(null);
const markInst = useRef([]);
const [pts, setPts] = useState(boundary.length ? [...boundary] : []);
const ptsRef = useRef(pts);

// Keep ptsRef in sync with state (for use in Leaflet callbacks)
useEffect(() => { ptsRef.current = pts; }, [pts]);

// Init Leaflet once on mount
useEffect(() => {
if (!mapDivRef.current || !window.L) return;
L.current = window.L;
const Lf = L.current;

// Compute initial center + zoom from boundary
let center = [48.513, -110.979];
let zoom = 14;
if (boundary.length > 1) {
const lats = boundary.map(p => p[0]), lngs = boundary.map(p => p[1]);
center = [(Math.min(...lats)+Math.max(...lats))/2, (Math.min(...lngs)+Math.max(...lngs))/2];
const span = Math.max(Math.max(...lats)-Math.min(...lats), Math.max(...lngs)-Math.min(...lngs));
zoom = Math.min(16, Math.max(11, Math.round(Math.log2(0.08/span)+13)));
}

const map = Lf.map(mapDivRef.current, {
center, zoom,
zoomControl: false,
attributionControl: true,
});
mapInst.current = map;

// ESRI satellite tiles — no API key required
Lf.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
maxZoom: 19,
attribution: '© Esri, DigitalGlobe, GeoEye',
}).addTo(map);

// Zoom control bottom-right
Lf.control.zoom({ position: 'bottomright' }).addTo(map);

// Click to place boundary points
if (!readOnly) {
map.on('click', e => {
const newPts = [...ptsRef.current, [e.latlng.lat, e.latlng.lng]];
setPts(newPts);
if (onBoundaryChange && newPts.length >= 3) onBoundaryChange([...newPts]);
});
}

return () => { map.remove(); mapInst.current = null; };
// eslint-disable-next-line react-hooks/exhaustive-deps
}, []);

// Sync React pts state → Leaflet overlays
useEffect(() => {
const Lf = L.current, map = mapInst.current;
if (!Lf || !map) return;

// Clear existing overlays
markInst.current.forEach(m => map.removeLayer(m));
markInst.current = [];
if (polyInst.current) { map.removeLayer(polyInst.current); polyInst.current = null; }

// Draw polygon (3+ pts)
if (pts.length >= 3) {
polyInst.current = Lf.polygon(pts, {
color: '#C07010', weight: 2.5,
fillColor: '#C07010', fillOpacity: 0.18,
}).addTo(map);
} else if (pts.length === 2) {
// Draw a line for 2 pts
polyInst.current = Lf.polyline(pts, { color: '#C07010', weight: 2.5 }).addTo(map);
}

// Draw numbered markers
pts.forEach((pt, i) => {
const icon = Lf.divIcon({
html: `<div style="width:20px;height:20px;border-radius:50%;background:#E8B84B;border:2px solid #A07020;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:bold;color:#1A0E04;line-height:1">${i+1}</div>`,
iconSize: [20, 20], iconAnchor: [10, 10], className: '',
});
const m = Lf.marker(pt, { icon, draggable: !readOnly });
if (!readOnly) {
m.on('dragend', e => {
const { lat, lng } = e.target.getLatLng();
const newPts = ptsRef.current.map((p, idx) => idx === i ? [lat, lng] : p);
setPts(newPts);
if (onBoundaryChange && newPts.length >= 3) onBoundaryChange([...newPts]);
});
}
m.addTo(map);
markInst.current.push(m);
});

// Notify parent when pts cleared
if (pts.length === 0 && onBoundaryChange) onBoundaryChange([]);
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [pts]);

const undo = () => setPts(p => { const n=p.slice(0,-1); if(onBoundaryChange&&n.length<3) onBoundaryChange([]); return n; });
const clear = () => { setPts([]); if(onBoundaryChange) onBoundaryChange([]); };
const nPts = pts.length;

return (
<div>
<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"5px"}}>
<span style={{fontSize:"11px",color:T.muted}}>
{readOnly
? "Drag to pan · Pinch to zoom"
: <>Drag to pan · Pinch to zoom · <strong style={{color:T.goldSoft}}>Click map to place corners</strong></>}
</span>
</div>
<div ref={mapDivRef} style={{width:"100%",height:`${height}px`,borderRadius:"8px",border:`1px solid ${T.borderHi}`,overflow:"hidden",cursor:readOnly?"grab":"crosshair"}}/>
{!readOnly&&(
<div style={{display:"flex",alignItems:"center",gap:"8px",marginTop:"8px",flexWrap:"wrap"}}>
<span style={{flex:1,fontSize:"12px",color:nPts>=3?T.green:T.muted}}>
{nPts<3?`Click to place corners — ${nPts} point${nPts!==1?"s":""} placed`:`✓ ${nPts} points — boundary auto-saved`}
</span>
<button style={{...mkBtn("ghost"),padding:"5px 11px",fontSize:"12px"}} onClick={undo} disabled={!nPts}>Undo</button>
<button style={{...mkBtn("ghost"),padding:"5px 11px",fontSize:"12px"}} onClick={clear} disabled={!nPts}>Clear</button>
</div>
)}
</div>
);
}
