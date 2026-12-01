export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');
.as-wrap { font-family: 'IBM Plex Mono', monospace; }
.as-wrap * { box-sizing: border-box; }
@keyframes as-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(45,122,31,0.25)} 50%{box-shadow:0 0 0 4px rgba(45,122,31,0)} }
.as-record-btn:not(:disabled):hover { filter: brightness(1.08); }
.as-record-btn:not(:disabled):active { transform: translateY(1px); }
.as-numkey:active { transform: translateY(1px); box-shadow: none !important; }
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #ede9e4; }
::-webkit-scrollbar-thumb { background: #9a8a72; border-radius: 2px; }
`;
// ── AgriScale design tokens (SCALE tab redesign) ───────────────────────────
// Flat, rounded-card look with color-coded sections instead of the old uniform
// tan/beige panels — each control group gets a hue that maps to what it is
// (storage = teal, commodity = amber, land = green), and the weight readout
// gets a dark, high-contrast "instrument" treatment instead of a pale box.
export const AS = {
  page:     "#F4F2EC",
  pageGradient: "linear-gradient(160deg, #182420 0%, #101815 55%, #0B120F 100%)",
  textOnDark:     "#F2F0E8",
  textOnDarkSoft: "#9BA79C",
  card:     "#FFFFFF",
  cardAlt:  "#F7F6F1",
  border:   "#E4E1D6",
  borderStrong: "#D3CFC0",
  text:     "#1C2420",
  textSoft: "#6B7268",
  textFaint:"#98988C",
  teal:     "#0F6E56", tealBg: "#E1F5EE", tealText: "#085041",
  amber:    "#BA7517", amberBg:"#FAEEDA", amberText:"#412402",
  green:    "#3B6D11", greenBg:"#EAF3DE", greenText:"#173404",
  blue:     "#185FA5", blueBg: "#E6F1FB", blueText: "#042C53",
  danger:   "#A32D2D", dangerBg:"#FCEBEB",
  readout:      "#0F1512",
  readoutMuted: "#7FA88F",
  readoutText:  "#E8F5EE",
  // Pulled from the Agri Logix badge mark (public/icons) — used sparingly
  // as brand accents (thin bars, underlines) rather than large fills.
  logoGreen:     "#1F3B22",
  logoGreenSoft: "#4FA95C",
  logoGold:      "#C9A227",
  logoGoldSoft:  "#E4C468",
};
// ── Modal helpers ─────────────────────────────────────────────────
export const moStyle = {position:"fixed",inset:0,background:"rgba(20,30,10,.75)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"};
export const cardStyle = {background:"#fff",border:"2px solid #b0a08a",borderRadius:"8px",padding:"24px",width:"100%",maxWidth:"340px",fontFamily:"'IBM Plex Mono',monospace"};
export const lblStyle = {fontSize:"11px",color:"#6a7280",letterSpacing:"0.15em",marginBottom:"4px",textAlign:"left"};
export const inStyle = {width:"100%",padding:"13px",fontFamily:"'IBM Plex Mono',monospace",fontSize:"15px",border:"1px solid #b0a08a",borderRadius:"4px",color:"#4a5568",background:"#f5f3ef",outline:"none",marginBottom:"10px"};
export const seStyle = {...inStyle,cursor:"pointer"};
export const hdrStyle = {fontFamily:"'Orbitron',monospace",fontSize:"13px",color:"#4a5568",letterSpacing:"0.12em",marginBottom:"16px",textAlign:"center"};
export const btnBase_static = {cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",borderRadius:"4px",fontWeight:"bold",transition:"all 0.15s"};
