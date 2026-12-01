

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function AgriPlanImportModal({ apAcresOv, apFields, apLoading, apSelected, btnBase, buildImportName, fields, importAPFields, importNameFormat, includeFieldNum, setAPAcresOv, setAPImportModal, setAPSelected, setImportNameFormat, setIncludeFieldNum }) {
return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
<div style={{background:"#1a2010",border:"1px solid #7a5a3a",borderRadius:"10px",padding:"24px",width:"100%",maxWidth:"420px",maxHeight:"80vh",display:"flex",flexDirection:"column",gap:"12px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"14px",color:"#d0b890",letterSpacing:"0.12em"}}>IMPORT FROM AGRIPLAN</div>
{apLoading&&<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",color:"#8a7860",textAlign:"center",padding:"20px"}}>READING AGRIPLAN...</div>}
{!apLoading&&apFields.length===0&&(
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",color:"#8a7860",textAlign:"center",padding:"20px",lineHeight:1.8}}>
{fields.length>0
? "ALL AGRIPLAN FIELDS ALREADY IN AGRISCALE"
: "NO FIELDS FOUND IN AGRIPLAN FOR THIS YEAR"}
</div>
)}
{!apLoading&&apFields.length>0&&(<>
<div style={{fontSize:"10px",color:"#8a7860",fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.08em"}}>
SELECT FIELDS TO IMPORT ({apSelected.size} OF {apFields.length} SELECTED)
</div>
<div style={{display:"flex",flexDirection:"column",gap:"6px",padding:"10px 12px",background:"rgba(255,255,255,0.03)",borderRadius:"6px",border:"1px solid rgba(255,255,255,0.08)"}}>
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8a9880",letterSpacing:"0.08em"}}>NAME IMPORTED FIELDS AS</div>
<div style={{display:"flex",gap:"10px"}}>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="radio" name="importNameFormat" checked={importNameFormat==="field"} onChange={()=>setImportNameFormat("field")} style={{accentColor:"#7a5a3a"}}/>
FIELD ONLY
</label>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="radio" name="importNameFormat" checked={importNameFormat==="farmField"} onChange={()=>setImportNameFormat("farmField")} style={{accentColor:"#7a5a3a"}}/>
FARM + FIELD
</label>
</div>
<label style={{display:"flex",alignItems:"center",gap:"6px",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#d0e4c0"}}>
<input type="checkbox" checked={includeFieldNum} onChange={()=>setIncludeFieldNum(v=>!v)} style={{accentColor:"#7a5a3a"}}/>
INCLUDE FIELD #
</label>
</div>
<div style={{overflowY:"auto",flex:1,display:"flex",flexDirection:"column",gap:"6px"}}>
{apFields.map(a=>{
const sel = apSelected.has(a.common);
return(
<label key={a.common} style={{display:"flex",alignItems:"center",gap:"10px",padding:"8px 12px",borderRadius:"5px",cursor:"pointer",background:sel?"rgba(122,90,58,0.18)":"rgba(255,255,255,0.04)",border:`1px solid ${sel?"#7a5a3a":"rgba(255,255,255,0.08)"}`,transition:"all .1s"}}>
<input type="checkbox" checked={sel} onChange={()=>{const n=new Set(apSelected);sel?n.delete(a.common):n.add(a.common);setAPSelected(n);}} style={{accentColor:"#7a5a3a",width:"14px",height:"14px",flexShrink:0}}/>
<div style={{flex:1,minWidth:0}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#e4d0c0",letterSpacing:"0.06em"}}>{buildImportName(a.common, a.farm, a.fieldNum)}</div>
{a.crop&&<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8a7860",marginTop:"2px"}}>{a.crop}</div>}
</div>
<div style={{display:"flex",alignItems:"center",gap:"4px",flexShrink:0}} onClick={e=>e.stopPropagation()}>
<input type="number" min="0" step="0.1" value={apAcresOv[a.common]??""} onChange={e=>setAPAcresOv(o=>({...o,[a.common]:e.target.value}))}
placeholder="acres" style={{width:"64px",background:"rgba(0,0,0,0.25)",border:`1px solid ${apAcresOv[a.common]?"rgba(255,255,255,0.15)":"#a06030"}`,borderRadius:"4px",padding:"4px 6px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#e4d0c0",textAlign:"right"}}/>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8a7860"}}>ac</span>
</div>
</label>
);
})}
</div>
<div style={{display:"flex",gap:"8px",paddingTop:"4px"}}>
<button onClick={()=>setAPSelected(new Set(apFields.map(a=>a.common)))} style={{...btnBase,flex:1,fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.06)",color:"#a89880"}}>SELECT ALL</button>
<button onClick={()=>setAPSelected(new Set())} style={{...btnBase,flex:1,fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.06)",color:"#a89880"}}>CLEAR</button>
</div>
<button onClick={importAPFields} disabled={apSelected.size===0} style={{...btnBase,padding:"10px",fontSize:"10px",letterSpacing:"0.12em",background:apSelected.size>0?"#7a5a3a":"#302820",color:apSelected.size>0?"#f0eeea":"#554838",boxShadow:apSelected.size>0?"0 2px 0 #503a20":"none",cursor:apSelected.size>0?"pointer":"not-allowed"}}>
IMPORT {apSelected.size>0?apSelected.size:""} FIELD{apSelected.size!==1?"S":""}
</button>
</>)}
<button onClick={()=>setAPImportModal(false)} style={{...btnBase,padding:"8px",fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.04)",color:"#8a7860"}}>CANCEL</button>
</div>
</div>;
}
