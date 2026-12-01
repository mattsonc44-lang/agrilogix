import { useState } from "react";
import JSZip from "jszip";
import { convexHull, parseGeoJSONFields, parseKMLFields, parseShapefileZip } from "../geo.js";
import { S, T, mkBtn } from "../theme.js";
import { genId } from "../utils.js";

// ── Import Fields Modal ───────────────────────────────────────────────
export function ImportFieldsModal({onClose,onImport,token}){
const[tab,setTab] =useState("file");
const[step,setStep] =useState("upload");
const[parsed,setParsed]=useState([]);
const[names,setNames] =useState({});
const[sel,setSel] =useState({});
const[err,setErr] =useState("");
const[busy,setBusy] =useState(false);
const[scanNote,setScanNote]=useState("");
const[mergeName,setMergeName]=useState("");

const processFields=(fields)=>{
if(!fields.length){setErr("No polygon fields found in this file.");return;}
setParsed(fields);
setNames(Object.fromEntries(fields.map(f=>[f.id,f.name])));
setSel(Object.fromEntries(fields.map(f=>[f.id,true])));
setStep("preview");
};

// ── File import ──
const handleFile=async(e)=>{
const file=e.target.files[0]; if(!file) return;
setBusy(true); setErr("");
try{
const ext=file.name.split(".").pop().toLowerCase();
if(ext==="geojson"||ext==="json"){
processFields(parseGeoJSONFields(await file.text()));
} else if(ext==="kml"){
processFields(parseKMLFields(await file.text()));
} else if(ext==="shp"){
processFields(await parseShapefileZip(await file.arrayBuffer()));
} else if(ext==="zip"){
const buf=await file.arrayBuffer();
const zip=await JSZip.loadAsync(buf);
const hasShp=Object.keys(zip.files).some(n=>n.toLowerCase().endsWith(".shp"));
if(hasShp){
// Shapefile zip — parse with shpjs (handles reprojection automatically)
processFields(await parseShapefileZip(buf));
} else {
// Assume KMZ — look for KML files inside
const kmlFiles=Object.values(zip.files).filter(f=>f.name.toLowerCase().endsWith(".kml")&&!f.dir);
if(!kmlFiles.length) throw new Error("No .shp or .kml file found inside the ZIP.");
const allFields=[];
for(const kmlFile of kmlFiles){
const kmlText=await kmlFile.async("text");
allFields.push(...parseKMLFields(kmlText));
}
processFields(allFields);
}
} else if(ext==="kmz"){
const zip=await JSZip.loadAsync(await file.arrayBuffer());
const kmlFiles=Object.values(zip.files).filter(f=>f.name.toLowerCase().endsWith(".kml")&&!f.dir);
if(!kmlFiles.length) throw new Error("No .kml file found inside the KMZ archive.");
const allFields=[];
for(const kmlFile of kmlFiles){
const kmlText=await kmlFile.async("text");
allFields.push(...parseKMLFields(kmlText));
}
processFields(allFields);
} else {
setErr(`Unsupported format: .${ext} — please use .zip, .shp, .kmz, .kml, .geojson, or .json`);
}
}catch(e){ setErr("Could not parse file: "+e.message); }
finally{ setBusy(false); }
};

// ── AI image scan ──
const handleScan=async(e)=>{
const file=e.target.files[0]; if(!file) return;
setBusy(true); setErr(""); setScanNote("");
try{
// Resize to max 1600px JPEG to keep payload manageable
const base64=await new Promise((res,rej)=>{
const img=new Image();
const url=URL.createObjectURL(file);
img.onload=()=>{
const MAX=1600;
const scale=Math.min(1,MAX/Math.max(img.width,img.height));
const c=document.createElement("canvas");
c.width=Math.round(img.width*scale);
c.height=Math.round(img.height*scale);
c.getContext("2d").drawImage(img,0,0,c.width,c.height);
c.toBlob(blob=>{
const r=new FileReader();
r.onload=()=>res(r.result.split(",")[1]);
r.onerror=rej; r.readAsDataURL(blob);
},"image/jpeg",0.82);
URL.revokeObjectURL(url);
};
img.onerror=rej; img.src=url;
});

const resp=await fetch("/.netlify/functions/scan-farm-map",{
method:"POST",
headers:{
"Content-Type":"application/json",
"Authorization":`Bearer ${token}`,
},
body:JSON.stringify({ image: base64 })
});

if(!resp.ok){
const body=await resp.text();
throw new Error(`API ${resp.status}: ${body.slice(0,300)}`);
}
const result=await resp.json();
if(result.error) throw new Error(result.error);
setScanNote(result.notes||"");
const fields=(result.fields||[]).map(f=>({
id:genId(), name:f.name||"Scanned Field",
acres:f.acres?String(f.acres):"", legalDesc:f.legalDesc||"",
boundary:Array.isArray(f.boundary)&&f.boundary.length>=3?f.boundary:[],
}));
processFields(fields);
}catch(e){ setErr("Scan failed: "+e.message); }
finally{ setBusy(false); }
};

const doImport=()=>{
onImport(parsed.filter(f=>sel[f.id]).map(f=>({...f,name:names[f.id]||f.name})));
onClose();
};
const allSel=parsed.every(f=>sel[f.id]);
const toggleAll=()=>setSel(Object.fromEntries(parsed.map(f=>[f.id,!allSel])));

const selCount=parsed.filter(f=>sel[f.id]).length;

const doMerge=()=>{
const toMerge=parsed.filter(f=>sel[f.id]);
if(toMerge.length<2) return;
const allPts=toMerge.flatMap(f=>f.boundary);
const hull=convexHull(allPts);
const totalAcres=toMerge.reduce((s,f)=>s+(parseFloat(f.acres)||0),0);
const newField={
id:genId(),
name:mergeName||toMerge.map(f=>names[f.id]||f.name).join(" + "),
acres:totalAcres?String(Math.round(totalAcres*10)/10):"",
legalDesc:"",
boundary:hull,
};
const remaining=parsed.filter(f=>!sel[f.id]);
const next=[...remaining,newField];
setParsed(next);
setNames(n=>({...n,[newField.id]:newField.name}));
setSel({[newField.id]:true});
setMergeName("");
};

const tabBtn=(id,label)=>({
...mkBtn("ghost"), padding:"6px 16px", fontSize:"13px",
background:tab===id?T.gold:"transparent",
color:tab===id?"#FDFAF4":T.muted,
border:`1px solid ${tab===id?T.gold:T.border}`,
borderRadius:"6px",
});

return(
<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:200,overflowY:"auto",display:"flex",justifyContent:"center",padding:"20px 12px"}}>
<div style={{background:"#E8DFD0",border:`1px solid ${T.borderHi}`,borderRadius:"12px",width:"100%",maxWidth:"620px",padding:"22px",alignSelf:"flex-start",marginTop:"10px"}}>

{/* Header */}
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"18px"}}>
<h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"20px",color:T.gold,margin:0}}>Import Fields</h2>
<button style={{...mkBtn("ghost"),padding:"5px 10px"}} onClick={onClose}>✕</button>
</div>

{step==="upload"&&<>
{/* Tabs */}
<div style={{display:"flex",gap:"8px",marginBottom:"18px"}}>
<button style={tabBtn("file","📂 Import File")} onClick={()=>{setTab("file");setErr("");}}>📂 Import File</button>
<button style={tabBtn("scan","🤖 Scan Map Image")} onClick={()=>{setTab("scan");setErr("");}}>🤖 Scan Map Image</button>
</div>

{tab==="file"&&(
<div>
<div style={{background:"#F8F4EC",border:`1px dashed ${T.borderHi}`,borderRadius:"8px",padding:"24px",textAlign:"center",marginBottom:"14px"}}>
<div style={{fontSize:"32px",marginBottom:"8px"}}>📂</div>
<p style={{color:T.text,fontWeight:600,marginBottom:"4px"}}>Drop your FSA / CLU file here</p>
<p style={{color:T.muted,fontSize:"12px",marginBottom:"16px"}}>Supports .zip (shapefile) · .shp · .kmz · .kml · .geojson · .json</p>
<label style={{...mkBtn("primary"),cursor:"pointer"}}>
Choose File
<input type="file" accept=".zip,.shp,.kmz,.kml,.geojson,.json" style={{display:"none"}} onChange={handleFile} disabled={busy}/>
</label>
</div>
<div style={{background:"#F5F5EC",border:`1px solid #D8D8B0`,borderRadius:"8px",padding:"12px",fontSize:"12px",color:T.muted}}>
<p style={{margin:"0 0 6px",fontWeight:600,color:"#6A6830"}}>📋 How to get your FSA file</p>
<p style={{margin:"0 0 4px"}}>1. Go to <strong style={{color:T.text}}>fsa.usda.gov</strong> → your local service center</p>
<p style={{margin:"0 0 4px"}}>2. Or download from <strong style={{color:T.text}}>datagateway.nrcs.usda.gov</strong></p>
<p style={{margin:"0 0 4px"}}>3. Request your CLU (Common Land Unit) boundaries — use <strong style={{color:T.text}}>KMZ</strong> format</p>
</div>
</div>
)}

{tab==="scan"&&(
<div>
<div style={{background:"#F8F4EC",border:`1px dashed ${T.borderHi}`,borderRadius:"8px",padding:"24px",textAlign:"center",marginBottom:"14px"}}>
<div style={{fontSize:"32px",marginBottom:"8px"}}>🤖</div>
<p style={{color:T.text,fontWeight:600,marginBottom:"4px"}}>Upload a photo of your FSA map</p>
<p style={{color:T.muted,fontSize:"12px",marginBottom:"4px"}}>Claude AI will read the section grid and extract field boundaries</p>
<p style={{color:"#8A6A30",fontSize:"11px",marginBottom:"16px"}}>Works best with maps showing township/range/section labels</p>
<label style={{...mkBtn("primary"),cursor:"pointer"}}>
Choose Image
<input type="file" accept="image/*" style={{display:"none"}} onChange={handleScan} disabled={busy}/>
</label>
</div>
{busy&&(
<div style={{textAlign:"center",padding:"16px",color:T.muted,fontSize:"13px"}}>
<div style={{fontSize:"24px",marginBottom:"8px"}}>⏳</div>
Analyzing map image…
</div>
)}
</div>
)}
</>}

{step==="preview"&&(
<div>
{scanNote&&<div style={{background:"#F5F5EC",border:`1px solid #D8D8B0`,borderRadius:"6px",padding:"10px 12px",marginBottom:"14px",fontSize:"12px",color:"#6A6830"}}>🤖 {scanNote}</div>}
<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"10px"}}>
<span style={{color:T.muted,fontSize:"13px"}}>{parsed.length} field{parsed.length!==1?"s":""} found — select which to import</span>
<button style={{...mkBtn("ghost"),padding:"4px 10px",fontSize:"12px"}} onClick={toggleAll}>{allSel?"Deselect All":"Select All"}</button>
</div>

{/* Merge bar — shows when 2+ fields are checked */}
{selCount>=2&&(
<div style={{display:"flex",gap:"8px",alignItems:"center",background:"#EDF2FB",border:`1px solid #A0B8E0`,borderRadius:"8px",padding:"10px 12px",marginBottom:"10px",flexWrap:"wrap"}}>
<span style={{fontSize:"12px",color:"#2A4A90",fontWeight:700}}>🔗 Merge {selCount} selected fields</span>
<input style={{...S.input,flex:"1 1 160px",padding:"5px 10px",fontSize:"12px"}} placeholder="Name for merged field (optional)" value={mergeName} onChange={e=>setMergeName(e.target.value)}/>
<button style={{...mkBtn("primary"),padding:"6px 14px",fontSize:"12px",background:"#2A4A9A",color:"#fff"}} onClick={doMerge}>Merge →</button>
</div>
)}

<div style={{maxHeight:"320px",overflowY:"auto",marginBottom:"14px"}}>
{parsed.map(f=>(
<div key={f.id} style={{display:"flex",gap:"10px",alignItems:"center",background:sel[f.id]?T.card:"#F5F0E8",border:`1px solid ${sel[f.id]?T.borderHi:T.border}`,borderRadius:"8px",padding:"10px 12px",marginBottom:"6px"}}>
<input type="checkbox" checked={!!sel[f.id]} onChange={e=>setSel(s=>({...s,[f.id]:e.target.checked}))} style={{width:"16px",height:"16px",accentColor:T.gold,flexShrink:0}}/>
<div style={{flex:1}}>
<input style={{...S.input,padding:"4px 8px",fontSize:"13px",fontWeight:600,marginBottom:"3px"}} value={names[f.id]||""} onChange={e=>setNames(n=>({...n,[f.id]:e.target.value}))} placeholder="Field name"/>
<span style={{fontSize:"11px",color:T.muted}}>{f.acres&&`${f.acres} ac · `}{f.boundary.length} boundary points{f.legalDesc&&` · ${f.legalDesc}`}</span>
</div>
</div>
))}
</div>
</div>
)}

{err&&<p style={{color:"#E05050",fontSize:"12px",margin:"0 0 12px",background:"#1A0808",padding:"8px 12px",borderRadius:"6px"}}>{err}</p>}
{busy&&step==="upload"&&tab==="file"&&<p style={{color:T.muted,fontSize:"12px",margin:"0 0 12px"}}>Parsing file…</p>}

<div style={{display:"flex",gap:"8px",justifyContent:"flex-end"}}>
{step==="preview"&&<button style={mkBtn("ghost")} onClick={()=>{setStep("upload");setParsed([]);}}>← Back</button>}
<button style={mkBtn("ghost")} onClick={onClose}>Cancel</button>
{step==="preview"&&<button style={mkBtn("primary")} onClick={doImport} disabled={!parsed.some(f=>sel[f.id])}>Import {parsed.filter(f=>sel[f.id]).length} Field{parsed.filter(f=>sel[f.id]).length!==1?"s":""}</button>}
</div>
</div>
</div>
);
}
