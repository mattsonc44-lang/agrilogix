

// Extracted from AgriScaleModule (index.jsx). Every prop is a value or setter
// from AgriScaleModule, passed under the same name.
export function FieldLogExportModal({ btnBase, exportToFieldLog, flExportData, flExportSel, flExporting, sendActualsToAgriPlan, setFLExportModal, setFLExportSel, setSendActualsToAgriPlan }) {
return <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
<div style={{background:"#1a2010",border:"1px solid #4a7535",borderRadius:"10px",padding:"24px",width:"100%",maxWidth:"480px",maxHeight:"85vh",display:"flex",flexDirection:"column",gap:"12px"}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"14px",color:"#b0c8a0",letterSpacing:"0.12em"}}>EXPORT HARVEST</div>
{flExportData.length===0&&(
<div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"11px",color:"#6a8060",textAlign:"center",padding:"20px"}}>NO FIELDS WITH LOADS TO EXPORT</div>
)}
{flExportData.length>0&&(<>
<div style={{fontSize:"10px",color:"#6a8060",fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.08em",lineHeight:1.6}}>
SELECT FIELDS TO WRITE AS HARVEST ACTIVITIES IN FIELDLOG AND/OR ACTUAL YIELD IN AGRIPLAN.
FIELDS WITHOUT A NAME MATCH IN EITHER MODULE ARE GREYED OUT THERE.
</div>
<label style={{display:"flex",alignItems:"center",gap:"8px",padding:"8px 10px",borderRadius:"5px",background:"rgba(74,117,53,0.1)",border:"1px solid rgba(74,117,53,0.3)",cursor:"pointer"}}>
<input type="checkbox" checked={sendActualsToAgriPlan} onChange={()=>setSendActualsToAgriPlan(v=>!v)} style={{accentColor:"#4a7535",width:"14px",height:"14px",flexShrink:0}}/>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"10px",color:"#b0c8a0",letterSpacing:"0.06em"}}>ALSO SEND ACTUAL BUSHELS TO AGRIPLAN</span>
</label>
<div style={{overflowY:"auto",flex:1,display:"flex",flexDirection:"column",gap:"6px"}}>
{flExportData.map(r=>{
const sel = flExportSel.has(r.asFieldId);
const canSel = !!r.flFieldId || r.apCommon;
return(
<label key={r.asFieldId} style={{display:"flex",alignItems:"flex-start",gap:"10px",padding:"10px 12px",borderRadius:"5px",cursor:canSel?"pointer":"not-allowed",background:sel?"rgba(74,117,53,0.15)":"rgba(255,255,255,0.04)",border:`1px solid ${sel?"#4a7535":canSel?"rgba(255,255,255,0.08)":"rgba(255,100,100,0.15)"}`,opacity:canSel?1:0.5,transition:"all .1s"}}>
<input type="checkbox" checked={sel&&canSel} disabled={!canSel} onChange={()=>{const n=new Set(flExportSel);sel?n.delete(r.asFieldId):n.add(r.asFieldId);setFLExportSel(n);}} style={{accentColor:"#4a7535",width:"14px",height:"14px",flexShrink:0,marginTop:"2px"}}/>
<div style={{flex:1}}>
<div style={{fontFamily:"'Orbitron',monospace",fontSize:"11px",color:"#d0e4c0",letterSpacing:"0.06em"}}>{r.name}</div>
<div style={{display:"flex",gap:"12px",marginTop:"5px",flexWrap:"wrap"}}>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8ab090"}}>{r.grainName}</span>
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8ab090"}}>{r.totalBu.toLocaleString()} BU</span>
{r.yieldPerAc&&<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8ab090"}}>{r.yieldPerAc} BU/AC</span>}
<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#8ab090"}}>{r.totalLbs.toLocaleString()} LBS</span>
</div>
<div style={{display:"flex",gap:"10px",marginTop:"4px",flexWrap:"wrap"}}>
{!r.flFieldId&&<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#c06060"}}>⚠ NO MATCH IN FIELDLOG</span>}
{sendActualsToAgriPlan&&!r.apCommon&&<span style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:"9px",color:"#c06060"}}>⚠ NO MATCH IN AGRIPLAN</span>}
</div>
</div>
</label>
);
})}
</div>
<button onClick={exportToFieldLog} disabled={flExportSel.size===0||flExporting}
style={{...btnBase,padding:"10px",fontSize:"10px",letterSpacing:"0.12em",background:flExportSel.size>0?"#4a7535":"#2a3020",color:flExportSel.size>0?"#f0eeea":"#4a5548",boxShadow:flExportSel.size>0?"0 2px 0 #2a5020":"none",cursor:flExportSel.size>0?"pointer":"not-allowed"}}>
{flExporting?"EXPORTING...":`EXPORT ${flExportSel.size} FIELD${flExportSel.size!==1?"S":""}`}
</button>
</>)}
<button onClick={()=>setFLExportModal(false)} style={{...btnBase,padding:"8px",fontSize:"9px",letterSpacing:"0.1em",background:"rgba(255,255,255,0.04)",color:"#6a8060"}}>CANCEL</button>
</div>
</div>;
}
