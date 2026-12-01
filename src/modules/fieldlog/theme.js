// ── Google Fonts ──────────────────────────────────────────────────────
if (!document.getElementById("fl-fonts")) {
const l=document.createElement("link");
l.id="fl-fonts"; l.rel="stylesheet";
l.href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Barlow:wght@300;400;600;700&display=swap";
document.head.appendChild(l);
}
// ── Design tokens ─────────────────────────────────────────────────────
export const T={
bg:"#F4EFE6",panel:"#E8DFD0",card:"#FFFFFF",cardHov:"#F0E8D8",
border:"#D8CEBC",borderHi:"#C4A468",
gold:"#C07010",goldSoft:"#D48820",
text:"#1E1408",muted:"#7A6645",faint:"#B8A880",
green:"#2A5E2A",blue:"#1E5078",danger:"#841A18",
// Dark page treatment — matches AgriScale's badge-derived palette so the
// two modules feel like one brand.
pageGradient:"linear-gradient(160deg, #182420 0%, #101815 55%, #0B120F 100%)",
logoGreen:"#1F3B22",logoGreenSoft:"#4FA95C",logoGold:"#C9A227",
};
export const S={
app: {fontFamily:"'Barlow',sans-serif",background:T.pageGradient,minHeight:"100vh",color:T.text,position:"relative",overflow:"hidden"},
header:{background:T.panel,borderBottom:`1px solid ${T.border}`,padding:"12px 20px",display:"flex",alignItems:"center",gap:"14px",position:"sticky",top:0,zIndex:50},
content:{padding:"20px",maxWidth:"1100px",margin:"0 auto"},
card: {background:T.card,border:`1px solid ${T.border}`,borderRadius:"10px",padding:"16px",marginBottom:"12px"},
label: {display:"block",fontSize:"12px",color:T.muted,textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700,marginBottom:"5px"},
input: {width:"100%",background:"#FFFFFF",border:`1px solid ${T.borderHi}`,borderRadius:"6px",padding:"11px 12px",color:T.text,fontSize:"16px",fontFamily:"'Barlow',sans-serif",outline:"none",boxSizing:"border-box"},
row: {marginBottom:"14px"},
g2: {display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px"},
g3: {display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"10px"},
sh: {fontFamily:"'Playfair Display',serif",fontSize:"16px",color:T.gold,margin:"0 0 14px 0"},
};
export const mkBtn=(v="primary")=>({
display:"inline-flex",alignItems:"center",gap:"6px",
padding:"11px 18px",borderRadius:"6px",
border:v==="ghost"?`1px solid ${T.border}`:v==="outline"?`1px solid ${T.gold}`:"none",
cursor:"pointer",fontSize:"14px",fontWeight:600,fontFamily:"'Barlow',sans-serif",
background:v==="primary"?T.gold:v==="danger"?T.danger:"transparent",
color:v==="primary"?"#FFFFFF":v==="danger"?"#FFFFFF":v==="outline"?T.gold:T.muted,
});
