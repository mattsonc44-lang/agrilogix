// ── Reusable "Save to Products?" prompt ───────────────────────────────────
export function SavePrompt({name, dismissed, onYes, onNo}) {
if(!name || name.trim().length < 2 || dismissed) return null;
return (
<div style={{marginTop:"5px",padding:"7px 10px",background:"#EEF6EE",border:"1px solid #A8CCA8",borderRadius:"5px",display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}}>
<span style={{fontSize:"12px",color:"#2A5A28",flex:1}}>💾 Add <strong>{name}</strong> to your Products list?</span>
<button onClick={onYes} style={{background:"#2A6A28",color:"#fff",border:"none",borderRadius:"4px",padding:"4px 10px",fontSize:"11px",cursor:"pointer",fontWeight:700,fontFamily:"inherit"}}>Yes</button>
<button onClick={onNo} style={{background:"none",border:"1px solid #A8CCA8",borderRadius:"4px",padding:"4px 10px",fontSize:"11px",cursor:"pointer",color:"#5A7A58",fontFamily:"inherit"}}>No</button>
</div>
);
}
