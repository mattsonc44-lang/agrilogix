// ── Shared UI ─────────────────────────────────────────────────────────────────
export function SCard({label,val,color,sub}){
  return(<div style={{background:"#ffffff",border:"1px solid #ccdda8",borderRadius:8,padding:"14px 16px",boxShadow:"0 1px 4px rgba(30,58,24,0.07)"}}>
    <div style={{fontSize:10,color:"#6a8a50",textTransform:"uppercase",letterSpacing:1,marginBottom:5}}>{label}</div>
    <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:18,fontWeight:500,color}}>{val}</div>
    {sub&&<div style={{fontSize:10,color:"#8a9a70",marginTop:3}}>{sub}</div>}
  </div>);
}
