import { useState, useEffect } from "react";
import { T } from "../theme.js";

// ── Inline notes editor ────────────────────────────────────────────────────────
export function InlineNotes({ value, onSave }) {
const [editing, setEditing] = useState(false);
const [text, setText] = useState(value || "");
useEffect(() => { setText(value || ""); }, [value]);

const commit = () => { setEditing(false); if (text !== (value||"")) onSave(text); };

if (editing) return (
<textarea autoFocus value={text} onChange={e=>setText(e.target.value)}
onBlur={commit} onClick={e=>e.stopPropagation()}
placeholder="Add field notes…"
style={{ width:"100%", resize:"none", height:62, fontSize:12, lineHeight:1.5,
fontFamily:"'Barlow',sans-serif", border:`1px solid ${T.borderHi}`, borderRadius:5,
padding:"6px 8px", color:T.text, background:"#FFFDF8", outline:"none",
boxSizing:"border-box" }}
/>
);
return (
<div onClick={e=>{e.stopPropagation();setEditing(true);}}
style={{ fontSize:12, color:value?T.muted:"#C4B89A", lineHeight:1.55, minHeight:44,
cursor:"text", padding:"6px 2px",
display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
{value || "Add notes…"}
</div>
);
}
