import { useState, useEffect } from "react";
import { Fg, Fs, Mo } from "../ui.jsx";
import { useVoiceInput } from "../../../fieldlog/utils.js";
import { buildServicePrompt, parseServiceReply, localServiceParse, vehicleLabel } from "../../voiceService.js";

// 🎤 Speak — talk, check which machine and whether it's done work or a to-do,
// then the Log Service / Add To-Do form opens filled in. Nothing is saved
// until that form is saved.
export function SpeakServiceMo({ vehicles, token, onClose, onContinue }) {
  const voice = useVoiceInput();
  const canListen = typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const [text, setText] = useState("");
  const [step, setStep] = useState("talk"); // talk | thinking | confirm
  const [res, setRes] = useState(null);
  const [aiFailed, setAiFailed] = useState(false);
  const sorted = [...vehicles].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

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
        body: JSON.stringify({ prompt: buildServicePrompt(text, sorted) }),
      });
      if (!resp.ok) throw new Error(String(resp.status));
      r = parseServiceReply((await resp.json()).text, text, sorted);
      setAiFailed(false);
    } catch (_) {
      r = localServiceParse(text, sorted);
      setAiFailed(true);
    }
    setRes(r);
    setStep("confirm");
  };

  const ready = res && res.vehicleId;
  const onSave = step === "talk" ? understand : step === "confirm" ? () => { if (ready) onContinue(res); } : () => {};
  const saveLabel = step === "talk" ? "Next →" : step === "confirm" ? (res?.kind === "todo" ? "Open To-Do →" : "Open Log Service →") : "…";
  const muted = { fontSize: "12px", color: "#6b7280", marginBottom: "10px" };

  return (
    <Mo title="🎤 Speak" onClose={onClose} onSave={onSave} saveLabel={saveLabel}>
      {step === "talk" && (<>
        <div style={muted}>
          Say the machine and what was done or what needs doing, like <i>"Changed oil and filter on the 4440 at 1,520 hours, $85"</i> or <i>"Semi 1 needs front tires before harvest."</i>
        </div>
        {canListen && (
          <button type="button" className={`btn ${voice.listening ? "btn-danger" : "btn-primary"}`} style={{ width: "100%", justifyContent: "center", marginBottom: "10px" }}
            onClick={() => voice.toggle(setText)}>
            {voice.listening ? "● Listening… tap to stop" : "🎤 Tap to talk"}
          </button>
        )}
        <textarea className="form-textarea" value={text} onChange={e => setText(e.target.value)} rows={4}
          placeholder={canListen ? "What you say shows up here. You can fix it before going on." : "Voice isn't available in this browser. Type it instead."} />
      </>)}

      {step === "thinking" && <div style={{ ...muted, textAlign: "center", padding: "24px 0" }}>Working out the machine and the work…</div>}

      {step === "confirm" && res && (<>
        <div style={muted}>{aiFailed ? "Couldn't reach the assistant, so this is a best guess from your words. Check it over." : "Here's what I heard. Change anything that's wrong."}</div>
        <Fg label="Machine *" full>
          <Fs value={res.vehicleId || ""} onChange={e => setRes({ ...res, vehicleId: e.target.value || null })}>
            <option value="">Pick a machine…</option>
            {sorted.map(v => <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>)}
          </Fs>
        </Fg>
        <Fg label="This is" full>
          <div style={{ display: "flex", gap: "6px" }}>
            {[["service", "🔧 Work done"], ["todo", "☑️ To-do"]].map(([k, l]) => (
              <button key={k} type="button" className={`btn btn-sm ${res.kind === k ? "btn-primary" : "btn-ghost"}`} onClick={() => setRes({ ...res, kind: k })}>{l}</button>
            ))}
          </div>
        </Fg>
        <div style={{ fontSize: "13px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "6px", padding: "10px 12px" }}>
          {res.kind === "todo" ? (<>
            <div><b>{res.todo.text}</b></div>
            <div style={{ color: "#6b7280", marginTop: "4px" }}>Priority {res.todo.priority}{res.todo.dueDate ? ` · due ${res.todo.dueDate}` : ""}</div>
          </>) : (<>
            <div><b>{res.record.type}</b> · {res.record.date}{res.record.hours ? ` · ${res.record.hours} hrs/mi` : ""}{res.record.cost ? ` · $${res.record.cost}` : ""}</div>
            {res.record.notes && <div style={{ color: "#374151", marginTop: "4px" }}>{res.record.notes}</div>}
            {res.record.parts.length > 0 && <div style={{ color: "#6b7280", marginTop: "4px" }}>Parts: {res.record.parts.map(p => `${p.qty}× ${p.desc}${p.unitCost ? ` @ $${p.unitCost}` : ""}`).join(", ")}</div>}
          </>)}
        </div>
        {!ready && <div style={{ fontSize: "12px", color: "#d97706", marginTop: "8px" }}>Pick the machine to go on.</div>}
        <div style={{ fontSize: "11px", color: "#9ca3af", marginTop: "8px" }}>You can change everything on the next screen. Nothing is saved until you press Save there.</div>
        <button type="button" className="btn btn-ghost btn-xs" style={{ marginTop: "8px" }} onClick={() => setStep("talk")}>← Re-record</button>
      </>)}
    </Mo>
  );
}
