import { genId } from "./utils.js";

// obj2arr imported from core/helpers

// Weather capture helpers (degToCompass, fmtWeather) moved to core/weather.js
// (shared, unit-tested) — imported at the top of this file.

// ── GeoJSON / KML parsers for field import ────────────────────────────
export const parseShapefileZip = async (arrayBuffer) => {
const shp = window.shp;
if (!shp) throw new Error("Shapefile library not loaded. Please refresh and try again.");
const geojson = await shp(arrayBuffer); // auto-reprojects to WGS84
const collections = Array.isArray(geojson) ? geojson : [geojson];
const fields = [];
for (const col of collections) {
if (!col?.features) continue;
for (const feat of col.features) {
if (!feat?.geometry) continue;
const props = feat.properties || {};
// Try common attribute names for field/tract identification
const name = props.FIELD_NAME || props.CLU_NAME || props.TRACT_NO
|| props.FIELD_ID || props.FIELDNAME || props.NAME
|| props.FLD_NAME || props.LABEL || props.ID
|| `Field ${fields.length + 1}`;
const acres = parseFloat(
props.CALC_ACRES || props.CLU_CALC_A || props.NET_ACRES
|| props.CALCACRES || props.ACRES || props.AREA_ACRES || ""
) || 0;
// Handle Polygon and MultiPolygon
let coords = null;
if (feat.geometry.type === "Polygon") {
coords = feat.geometry.coordinates[0]; // outer ring
} else if (feat.geometry.type === "MultiPolygon") {
// Use the largest ring
coords = feat.geometry.coordinates
.map(p => p[0])
.sort((a, b) => b.length - a.length)[0];
}
if (!coords || coords.length < 3) continue;
// GeoJSON is [lng, lat] — flip to [lat, lng] for Leaflet
const boundary = coords.map(([lng, lat]) => [lat, lng]);
fields.push({ id: genId(), name: String(name), acres: acres || "", boundary });
}
}
return fields;
};
export const parseGeoJSONFields = (text) => {
const gj = JSON.parse(text);
const features = gj.type==="FeatureCollection" ? gj.features
: gj.type==="Feature" ? [gj]
: gj.features ? gj.features : [];
return features
.filter(f=>f.geometry&&(f.geometry.type==="Polygon"||f.geometry.type==="MultiPolygon"))
.map((f,i)=>{
const p=f.properties||{};
// Coordinates: GeoJSON is [lng,lat] → we store [lat,lng]
let ring;
if(f.geometry.type==="Polygon"){
ring=f.geometry.coordinates[0];
} else {
// MultiPolygon — take the largest ring
const rings=f.geometry.coordinates.map(poly=>poly[0]);
ring=rings.reduce((a,b)=>a.length>b.length?a:b);
}
const boundary=ring.map(([lng,lat])=>[lat,lng]);
// Auto-name from common FSA CLU property names
const cluNum = p.clu_number||p.CLU_NUMBER||p.field_number||p.FIELD_NUMBER||p.FLD_NUM||"";
const tractNum= p.tract_number||p.TRACT_NUMBER||p.TRACT_NO||"";
const label = p.label||p.LABEL||p.name||p.NAME||"";
const name = label ? label
: cluNum&&tractNum ? `Tract ${tractNum} Field ${cluNum}`
: cluNum ? `Field ${cluNum}`
: tractNum ? `Tract ${tractNum}`
: `Field ${i+1}`;
const acres = p.clu_calculated_acreage||p.CLU_CALCULATED_ACREAGE
||p.clu_official_acreage ||p.CLU_OFFICIAL_ACREAGE
||p.CALCACRES||p.GIS_ACRES||p.acres||p.ACRES||"";
const legalDesc = p.legal_description||p.LEGAL_DESCRIPTION||"";
return { id:genId(), name, acres:acres?String(Math.round(Number(acres)*10)/10):"", legalDesc, boundary };
});
};
export const parseKMLFields = (text) => {
const doc=new DOMParser().parseFromString(text,"text/xml");
return Array.from(doc.querySelectorAll("Placemark"))
.filter(p=>p.querySelector("Polygon"))
.map((p,i)=>{
const name=p.querySelector("name")?.textContent||`Field ${i+1}`;
const coordStr=p.querySelector("Polygon outerBoundaryIs coordinates, Polygon coordinates")?.textContent?.trim()||"";
const boundary=coordStr.split(/\s+/).filter(c=>c.includes(","))
.map(c=>{ const[lng,lat]=c.split(","); return[parseFloat(lat),parseFloat(lng)]; })
.filter(c=>!isNaN(c[0])&&!isNaN(c[1]));
return{id:genId(),name,acres:"",legalDesc:"",boundary};
});
};
// ── Convex hull for merging field boundaries ──────────────────────────
export const convexHull = (pts) => {
if(pts.length<=2) return pts;
const s=[...pts].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
const cross=(o,a,b)=>(a[1]-o[1])*(b[0]-o[0])-(a[0]-o[0])*(b[1]-o[1]);
const lower=[];
for(const p of s){ while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop(); lower.push(p); }
const upper=[];
for(let i=s.length-1;i>=0;i--){ const p=s[i]; while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop(); upper.push(p); }
lower.pop(); upper.pop();
return lower.concat(upper);
};
// ── PLSS legal description → boundary calculator ─────────────────────
// Montana Principal Meridian anchor
const MT_MERIDIAN = { lat: 45.7764, lng: -111.0667 };
const DEG_PER_TWP = 0.08682; // ~6 miles latitude
const DEG_PER_RNG = 0.10853; // ~6 miles longitude at ~48°N
// Section layout within a township (1-36, boustrophedon)
const SECTION_ROW_COL = {};
const rows = [[1,2,3,4,5,6],[12,11,10,9,8,7],[13,14,15,16,17,18],[24,23,22,21,20,19],[25,26,27,28,29,30],[36,35,34,33,32,31]];
rows.forEach((row,r)=>row.forEach((sec,c)=>{ SECTION_ROW_COL[sec]={r,c}; }));
const parseLegal = (str) => {
if(!str) return null;
const s = str.toUpperCase().replace(/[^A-Z0-9\s]/g," ").replace(/\s+/g," ").trim();
// Quarter: NW NE SW SE or N½ S½ E½ W½
const qMatch = s.match(/\b(NW|NE|SW|SE|N2|S2|E2|W2|N1|S1|E1|W1)\b/);
// Section
const secMatch = s.match(/\bSEC(?:TION)?\s*(\d{1,2})\b|^(\d{1,2})\b/);
// Township: T34N or 34N
const twpMatch = s.match(/T?\s*(\d{1,3})\s*N\b/i);
// Range: R15E or R15W
const rngMatch = s.match(/R?\s*(\d{1,3})\s*([EW])\b/i);
if(!twpMatch||!rngMatch) return null;
const twp = parseInt(twpMatch[1]);
const rng = parseInt(rngMatch[1]);
const rngDir = rngMatch[2].toUpperCase();
const sec = secMatch ? parseInt(secMatch[1]||secMatch[2]) : 1;
const quarter = qMatch ? qMatch[1] : null;
if(sec<1||sec>36) return null;

// SW corner of township
const twpSW_lat = MT_MERIDIAN.lat + (twp-1)*DEG_PER_TWP;
const rngOffset = rngDir==="E" ? (rng-1)*DEG_PER_RNG : -(rng)*DEG_PER_RNG;
const twpSW_lng = MT_MERIDIAN.lng + rngOffset;

// Section SW corner within township
const {r,c} = SECTION_ROW_COL[sec] || {r:0,c:0};
const secH = DEG_PER_TWP/6, secW = DEG_PER_RNG/6;
// Rows go S→N (row 0 is north), cols go W→E
const secSW_lat = twpSW_lat + (5-r)*secH;
const secSW_lng = twpSW_lng + c*secW;

// Quarter section
let minLat=secSW_lat, maxLat=secSW_lat+secH;
let minLng=secSW_lng, maxLng=secSW_lng+secW;
if(quarter){
const midLat=(minLat+maxLat)/2, midLng=(minLng+maxLng)/2;
if(quarter==="NW"||quarter==="N1"||quarter==="N2"){ minLat=midLat; }
if(quarter==="SW"||quarter==="S1"||quarter==="S2"){ maxLat=midLat; }
if(quarter==="NE"||quarter==="SE"||quarter==="E1"||quarter==="E2"){ minLng=midLng; }
if(quarter==="NW"||quarter==="SW"||quarter==="W1"||quarter==="W2"){ maxLng=midLng; }
if(quarter==="NE"){ minLat=midLat; minLng=midLng; }
if(quarter==="SW"){ maxLat=midLat; maxLng=midLng; }
if(quarter==="SE"){ maxLat=midLat; minLng=midLng; }
if(quarter==="NW"){ minLat=midLat; maxLng=midLng; }
}
const acres = quarter ? 160 : 640;
return {
boundary:[[minLat,minLng],[minLat,maxLng],[maxLat,maxLng],[maxLat,minLng]],
center:[(minLat+maxLat)/2,(minLng+maxLng)/2],
acres: String(acres),
};
};
