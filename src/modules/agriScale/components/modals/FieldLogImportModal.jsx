

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function FieldLogImportModal({ btnBase, buildImportName, fields, flAcresOv, flApByName, flFields, flLoading, flSelected, importFLFields, importNameFormat, includeFieldNum, setFLAcresOv, setFLImportModal, setFLSelected, setImportNameFormat, setIncludeFieldNum }) {
return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
<div style={{background:"#1a2010",border:"1px solid #4a7535",borderRadius:"10px",padding:"24px",width:"100%",maxWidth:"420px",maxHeight:"80vh",display:"flex",flexDirection:"column",gap:"12px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"14px",color:"#b0c8a0",letterSpacing:"0.12em"}}>IMPORT FROM FIELDLOG</div>
{flLoading&&<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",color:"#6a8060",textAlign:"center",padding:"20px"}}>READING FIELDLOG...</div>}
{!flLoading&&flFields.length===0&&(
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",color:"#6a8060",textAlign:"center",padding:"20px",lineHeight:1.8}}>
{fields.length>0
? "ALL SEEDED FIELDS ALREADY IN AGRISCALE"
: "NO SEEDED FIELDS FOUND IN FIELDLOG\nLOG A SEEDING ACTIVITY FIRST"}
</div>
)}
{!flLoading&&flFields.length>0&&(<>
<div style={{fontSize:"10px",color:"#6a8060",fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.08em"}}>
SELECT FIELDS TO IMPORT ({flSelected.size} OF {flFields.length} SELECTED)
</div>
<div style={{display:"flex",flexDirection:"column",gap:"6px",padding:"10px 12px",background:"rgba(255,255,255,0.03)",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.08)"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8a9880",letterSpacing:"0.08em"}}>NAME IMPORTED FIELDS AS</div>
<div style={{display:"flex",gap:"10px"}}>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="radio" name="importNameFormat" checked={importNameFormat==="field"} onChange={()=>setImportNameFormat("field")} style={{accentColor:"#4a7535"}}/>
FIELD ONLY
</label>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="radio" name="importNameFormat" checked={importNameFormat==="farmField"} onChange={()=>setImportNameFormat("farmField")} style={{accentColor:"#4a7535"}}/>
FARM + FIELD
</label>
</div>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="checkbox" checked={includeFieldNum} onChange={()=>setIncludeFieldNum(v=>!v)} style={{accentColor:"#4a7535"}}/>
INCLUDE FIELD #
</label>
</div>
<div style={{overflowY:"auto",flex:1,display:"flex",flexDirection:"column",gap:"6px"}}>
{flFields.map(f=>{
const sel = flSelected.has(f.id);
return(
<label key={f.id} style={{display:"flex",alignItems:"center",gap:"10px",padding:"8px 12px",borderRadius:"5px",cursor:"pointer",background:sel?"rgba(74,117,53,0.15)":"rgba(255,255,255,0.04)",border:`1px solid ${sel?"#4a7535":"rgba(255,255,255,0.08)"}`,transition:"all .1s"}}>
<input type="checkbox" checked={sel} onChange={()=>{const n=new Set(flSelected);sel?n.delete(f.id):n.add(f.id);setFLSelected(n);}} style={{accentColor:"#4a7535",width:"14px",height:"14px",flexShrink:0}}/>
<div style={{flex:1,minWidth:0}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#d0e4c0",letterSpacing:"0.06em"}}>{buildImportName(f.name, flApByName[(f.name||"").trim().toLowerCase()]?.farm || (f.notes||"").match(/^Farm:\s*(.+)$/)?.[1] || "", flApByName[(f.name||"").trim().toLowerCase()]?.fieldNum)}</div>
</div>
<div style={{display:"flex",alignItems:"center",gap:"4px",flexShrink:0}} onClick={e=>e.stopPropagation()}>
<input type="number" min="0" step="0.1" value={flAcresOv[f.id]??""} onChange={e=>setFLAcresOv(o=>({...o,[f.id]:e.target.value}))}
placeholder="acres" style={{width:"64px",background:"rgba(0,0,0,0.25)",border:`1px solid ${flAcresOv[f.id]?"rgba(255,255,255,0.15)":"#a06030"}`,borderRadius:"4px",padding:"4px 6px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0",textAlign:"right"}}/>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#6a8060"}}>ac</span>
</div>
</label>
);
})}
</div>
<div style={{display:"flex",gap:"8px",paddingTop:"4px"}}>
<button onClick={()=>setFLSelected(new Set(flFields.map(f=>f.id)))} style={{...btnBase,flex:1,fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.06)",color:"#8a9880"}}>SELECT ALL</button>
<button onClick={()=>setFLSelected(new Set())} style={{...btnBase,flex:1,fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.06)",color:"#8a9880"}}>CLEAR</button>
</div>
<button onClick={importFLFields} disabled={flSelected.size===0} style={{...btnBase,padding:"10px",fontSize:"10px",letterSpacing:"0.12em",background:flSelected.size>0?"#4a7535":"#2a3020",color:flSelected.size>0?"#f0eeea":"#4a5548",boxShadow:flSelected.size>0?"0 2px 0 #2a5020":"none",cursor:flSelected.size>0?"pointer":"not-allowed"}}>
IMPORT {flSelected.size>0?flSelected.size:""} FIELD{flSelected.size!==1?"S":""}
</button>
</>)}
<button onClick={()=>setFLImportModal(false)} style={{...btnBase,padding:"8px",fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.04)",color:"#6a8060"}}>CANCEL</button>
</div>
</div>;
}
