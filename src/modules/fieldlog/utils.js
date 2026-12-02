import { useState, useRef } from "react";

// ── Helpers ───────────────────────────────────────────────────────────
export const genId = ()=>`${Date.now()}_${Math.random().toString(36).substr(2,5)}`;
export const nowLocal = ()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}T${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; };
export const fmtDate = (iso)=>{ try{return new Date(iso).toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}catch{return iso||""} };
// ── Add / Edit Activity Modal ─────────────────────────────────────────

// ── Voice-to-text hook ─────────────────────────────────────────────
export function useVoiceInput() {
const [listening, setListening] = useState(false);
const recRef = useRef(null);

const toggle = (onUpdate) => {
if (listening) {
recRef.current?.stop();
setListening(false);
return;
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SR) { alert("Voice input requires Chrome or Edge."); return; }
const rec = new SR();
recRef.current = rec;
rec.continuous = true;
rec.interimResults = true;
rec.lang = "en-US";
rec.onresult = e => {
const t = Array.from(e.results).map(r => r[0].transcript).join(" ");
onUpdate(t);
};
rec.onend = () => setListening(false);
rec.onerror = () => setListening(false);
rec.start();
setListening(true);
};

const stop = () => { recRef.current?.stop(); setListening(false); };

return { listening, toggle, stop };
}
// ── Products Library Modal ────────────────────────────────────────────────────
// Converts a calcTankMixTotals() line item (the actual amount applied, in
// whatever unit the chemical was logged in) into the unit the chemical's
// on-hand inventory is tracked in. Returns null when there's no reliable
// conversion (e.g. inventory tracked in "totes" — no fixed size to assume),
// so the caller can skip decrementing rather than guess.
export function chemAmountInInvUnit(tot, invUnit){
if(!tot || tot.total==null) return null;
const totalUnit=(tot.totalUnit||"").toLowerCase();
const gal=tot.totalGal;
if(gal!=null && !tot.totalGalAmbiguous){
if(invUnit==="gal") return gal;
if(invUnit==="L") return gal*3.78541;
if(invUnit==="qt") return gal*4;
}
const lbsPerUnit = {lbs:1, oz:1/16, g:1/453.592, kg:2.20462};
if(invUnit==="lbs" && lbsPerUnit[totalUnit]!=null) return tot.total*lbsPerUnit[totalUnit];
if(invUnit.toLowerCase()===totalUnit) return tot.total;
return null;
}
