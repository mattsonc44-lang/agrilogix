// "Speak an activity" (Home screen) — turn a spoken sentence like
// "sprayed north flat this morning with 10 gallons of Roundup" into
// {fieldId, type, date, notes}. The AI call does most of the work; the local
// matcher below is the fallback when the AI is unreachable (offline, error)
// and also checks the AI's field pick against the real field list.

export const VOICE_ACTIVITY_TYPES = {
  seeding:     ["seed", "seeded", "seeding", "plant", "planted", "planting", "drill", "drilled", "sow", "sowed", "sown"],
  spraying:    ["spray", "sprayed", "spraying", "herbicide", "fungicide", "insecticide", "burnoff", "burn off", "desiccat"],
  scouting:    ["scout", "scouted", "scouting", "checked", "walked", "looked at", "inspected"],
  harvest:     ["harvest", "harvested", "harvesting", "combine", "combined", "combining", "swath", "swathed", "bushels"],
  tillage:     ["till", "tilled", "tillage", "cultivat", "disc", "disced", "disked", "harrow", "harrowed", "worked"],
  rockPicking: ["rock", "rocks", "rock picking", "picked rock"],
  soilTest:    ["soil test", "soil sample", "soil samples", "sampled"],
};
const TYPE_IDS = [...Object.keys(VOICE_ACTIVITY_TYPES), "other"];

const norm = s => (s || "").toLowerCase().replace(/[^a-z0-9½ ]+/g, " ").replace(/\s+/g, " ").trim();

// Best field for a spoken phrase: whole name found in the text wins (longest
// name first, so "North Flat East" beats "North Flat"); otherwise the field
// sharing the most words with it. Returns null when nothing is close.
export function matchField(text, fields) {
  const t = ` ${norm(text)} `;
  if (!t.trim() || !fields?.length) return null;
  const byLen = [...fields].filter(f => norm(f.name)).sort((a, b) => norm(b.name).length - norm(a.name).length);
  const exact = byLen.find(f => t.includes(` ${norm(f.name)} `));
  if (exact) return exact;
  const words = new Set(t.trim().split(" "));
  const STOP = new Set(["the", "a", "of", "field", "quarter", "on", "in", "at"]);
  let best = null, bestScore = 0;
  for (const f of byLen) {
    const fw = norm(f.name).split(" ").filter(w => !STOP.has(w));
    if (!fw.length) continue;
    const hits = fw.filter(w => words.has(w)).length;
    const score = hits / fw.length;
    if (hits > 0 && score > bestScore) { best = f; bestScore = score; }
  }
  return bestScore >= 0.5 ? best : null;
}

export function guessType(text) {
  const t = ` ${norm(text)} `;
  let best = null, bestPos = Infinity;
  for (const [type, kws] of Object.entries(VOICE_ACTIVITY_TYPES)) {
    for (const k of kws) {
      const i = t.indexOf(` ${k}`);
      if (i !== -1 && i < bestPos) { best = type; bestPos = i; }
    }
  }
  return best;
}

// "yesterday" / "today" → a datetime-local string; anything else → now.
export function guessDate(text, now = new Date()) {
  const d = new Date(now);
  if (/\byesterday\b/i.test(text || "")) d.setDate(d.getDate() - 1);
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function localParse(transcript, fields, now = new Date()) {
  const f = matchField(transcript, fields);
  return { fieldId: f?.id || null, type: guessType(transcript), date: guessDate(transcript, now), notes: (transcript || "").trim() };
}

export function buildPrompt(transcript, fields, now = new Date()) {
  const today = guessDate("", now).slice(0, 10);
  const list = fields.map(f => `- ${f.name}`).join("\n");
  return `A farmer spoke this into their phone to log a field activity:
"${transcript}"

Today is ${today}. Their fields are:
${list}

Work out which field they mean (it may be misheard or abbreviated — pick the closest name from the list, or "" if none fits), which activity it is (one of: ${TYPE_IDS.join(", ")}), and the date (YYYY-MM-DD; "yesterday" means the day before today; today if not said).
Return ONLY raw JSON, no markdown: {"field":"","type":"","date":"","notes":""}
"notes" is the farmer's words tidied into one or two plain sentences, keeping every product, rate, amount and observation.`;
}

// Merge the AI's answer with the local guess. Never trusts a field name the
// AI made up — it must resolve to a real field.
export function parseAiReply(text, transcript, fields, now = new Date()) {
  const local = localParse(transcript, fields, now);
  let j = null;
  try {
    const m = (text || "").match(/\{[\s\S]*\}/);
    j = m ? JSON.parse(m[0]) : null;
  } catch (_) { j = null; }
  if (!j) return local;
  const aiField = j.field ? (fields.find(f => norm(f.name) === norm(j.field)) || matchField(j.field, fields)) : null;
  const type = TYPE_IDS.includes(j.type) ? j.type : local.type;
  let date = local.date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(j.date || "")) date = `${j.date}${local.date.slice(10)}`;
  return {
    fieldId: aiField?.id || local.fieldId,
    type,
    date,
    notes: (typeof j.notes === "string" && j.notes.trim()) || local.notes,
  };
}
