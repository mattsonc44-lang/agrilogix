import { useState, useEffect } from "react";
import { T, mkBtn } from "../../core/theme.js";
import { useVoiceInput } from "../fieldlog/utils.js";
import { buildPrompt, parseAiReply, localParse } from "./voiceActivity.js";

const TYPES = [
  ["seeding", "🌱", "Seeding"], ["spraying", "💧", "Spraying"], ["scouting", "🔍", "Scouting"],
  ["harvest", "🌾", "Harvest"], ["tillage", "🚜", "Tillage"], ["rockPicking", "🪨", "Rock Picking"],
  ["soilTest", "🧪", "Soil Test"], ["other", "📝", "Other"],
];

// 🎤 Speak an activity — talk, check what it heard, then the AgriField add
// form opens already filled in. Nothing is saved until you save that form.
export default function SpeakActivity({ fields, token, onClose, onContinue }) {
  const voice = useVoiceInput();
  const canListen = typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const [text, setText] = useState("");
  const [step, setStep] = useState("talk"); // talk | thinking | confirm
  const [res, setRes] = useState(null);
  const [aiFailed, setAiFailed] = useState(false);
  const sorted = [...fields].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  useEffect(() => { if (canListen) voice.toggle(setText); return () => voice.stop(); }, []);

  const understand = async () => {
    voice.stop();
    if (!text.trim()) return;
    setStep("thinking");
    let r;
    try {
      const resp = await fetch("/.netlify/functions/ai-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ prompt: buildPrompt(text, sorted) }),
      });
      if (!resp.ok) throw new Error(String(resp.status));
      const j = await resp.json();
      r = parseAiReply(j.text, text, sorted);
      setAiFailed(false);
    } catch (_) {
      r = localParse(text, sorted);
      setAiFailed(true);
    }
    setRes(r);
    setStep("confirm");
  };

  const label = { fontSize: "11px", color: T.muted, textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 700, marginBottom: "6px" };
  const input = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: "8px", border: `1px solid ${T.border}`, background: T.bg, color: T.text, fontFamily: "'Barlow',sans-serif", fontSize: "14px" };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(30,20,8,.45)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-label="Speak an activity" style={{ background: T.card, borderRadius: "12px", width: "100%", maxWidth: "440px", maxHeight: "86vh", overflowY: "auto", padding: "22px", fontFamily: "'Barlow',sans-serif" }}>
        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: "18px", color: T.brand, marginBottom: "2px" }}>🎤 Speak an activity</div>

        {step === "talk" && (<>
          <div style={{ fontSize: "12px", color: T.muted, marginBottom: "14px" }}>
            Say the field, what you did, and any products or rates, like <i>"Sprayed North Flat this morning, Liberty at 1.35 litres an acre."</i>
          </div>
          {canListen && (
            <button onClick={() => voice.toggle(setText)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", width: "100%", padding: "12px", marginBottom: "10px", borderRadius: "10px", border: "none", cursor: "pointer", fontWeight: 700, fontSize: "14px", fontFamily: "'Barlow',sans-serif", background: voice.listening ? T.danger : T.brand, color: "#fff" }}>
              {voice.listening ? "● Listening… tap to stop" : "🎤 Tap to talk"}
            </button>
          )}
          <textarea value={text} onChange={e => setText(e.target.value)} rows={4}
            placeholder={canListen ? "What you say shows up here. You can fix it before going on." : "Voice isn't available in this browser. Type what you did instead."}
            style={{ ...input, resize: "vertical" }} />
          <div style={{ display: "flex", gap: "8px", marginTop: "14px" }}>
            <button onClick={onClose} style={{ ...mkBtn("ghost"), flex: 1, justifyContent: "center" }}>Cancel</button>
            <button onClick={understand} disabled={!text.trim()} style={{ ...mkBtn("primary"), flex: 2, justifyContent: "center", opacity: text.trim() ? 1 : 0.5 }}>Next →</button>
          </div>
        </>)}

        {step === "thinking" && (
          <div style={{ padding: "30px 0", textAlign: "center", color: T.muted, fontSize: "13px" }}>Working out the field and activity…</div>
        )}

        {step === "confirm" && res && (<>
          <div style={{ fontSize: "12px", color: T.muted, marginBottom: "14px" }}>
            {aiFailed ? "Couldn't reach the assistant, so this is a best guess from your words. Check it over." : "Here's what I heard. Change anything that's wrong."}
          </div>
          <div style={label}>Field</div>
          <select value={res.fieldId || ""} onChange={e => setRes({ ...res, fieldId: e.target.value || null })} style={{ ...input, marginBottom: "14px", borderColor: res.fieldId ? T.border : T.warning }}>
            <option value="">Pick a field…</option>
            {sorted.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <div style={label}>Activity</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "14px" }}>
            {TYPES.map(([id, icon, name]) => (
              <button key={id} onClick={() => setRes({ ...res, type: id })} style={{ padding: "6px 10px", borderRadius: "16px", cursor: "pointer", fontSize: "12px", fontWeight: 600, fontFamily: "'Barlow',sans-serif", border: `1px solid ${res.type === id ? T.brand : T.border}`, background: res.type === id ? T.brand : T.bg, color: res.type === id ? "#fff" : T.text }}>
                {icon} {name}
              </button>
            ))}
          </div>
          <div style={label}>Date</div>
          <input type="datetime-local" value={res.date} onChange={e => setRes({ ...res, date: e.target.value })} style={{ ...input, marginBottom: "14px" }} />
          <div style={label}>Notes</div>
          <textarea value={res.notes} onChange={e => setRes({ ...res, notes: e.target.value })} rows={3} style={{ ...input, resize: "vertical" }} />
          <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
            <button onClick={() => setStep("talk")} style={{ ...mkBtn("ghost"), flex: 1, justifyContent: "center" }}>← Re-record</button>
            <button onClick={() => onContinue(res)} disabled={!res.fieldId || !res.type} style={{ ...mkBtn("primary"), flex: 2, justifyContent: "center", opacity: res.fieldId && res.type ? 1 : 0.5 }}>Open form to save →</button>
          </div>
          <div style={{ fontSize: "11px", color: T.faint, marginTop: "8px", textAlign: "center" }}>Nothing is saved until you press Save on the next screen.</div>
        </>)}
      </div>
    </div>
  );
}
