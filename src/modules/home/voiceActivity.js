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

const NUM_WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, won: 1, to: null, too: null, for: null, ate: 8 };
// Lowercase, drop apostrophes ("Grandma's" → "grandmas"), punctuation → space,
// spoken numbers → digits ("field one" → "field 1").
const norm = s => (s || "").toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9½ ]+/g, " ").replace(/\s+/g, " ").trim()
  .split(" ").map(w => (NUM_WORDS[w] != null ? String(NUM_WORDS[w]) : w)).join(" ");
// "grandmas" / "grandma" / "grandmas" all compare equal.
const stem = w => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const STOP = new Set(["the", "a", "of", "field", "fields", "quarter", "on", "in", "at", "and", "with", "to"]);
const words = s => norm(s).split(" ").filter(Boolean);

// How well a spoken phrase matches one field name, 0–1. Every distinctive
// word of the name counts; a number in the name must be the number said
// (so "field 1 grandmas" never lands on "Mike Field 4").
export function scoreField(text, name) {
  const said = new Set(words(text).map(stem));
  const saidNums = words(text).filter(w => /^\d+$/.test(w));
  const nameWords = words(name).filter(w => !STOP.has(w));
  if (!nameWords.length) return 0;
  const nums = nameWords.filter(w => /^\d+$/.test(w));
  if (nums.length && saidNums.length && !nums.some(n => saidNums.includes(n))) return 0;
  const hits = nameWords.filter(w => said.has(stem(w))).length;
  const named = nameWords.filter(w => !/^\d+$/.test(w));
  if (named.length && !named.some(w => said.has(stem(w)))) return 0; // a number alone isn't enough
  return hits / nameWords.length;
}

// Best field for a spoken phrase, or null when nothing is close. Ties go to
// the name with more matching words ("North Flat East" over "North Flat"
// only when "east" was said).
export function matchField(text, fields) {
  if (!norm(text) || !fields?.length) return null;
  let best = null, bestScore = 0, bestLen = 0;
  for (const f of fields) {
    const sc = scoreField(text, f.name);
    const len = words(f.name).length;
    if (sc > bestScore || (sc === bestScore && sc > 0 && len > bestLen)) { best = f; bestScore = sc; bestLen = len; }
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

Work out which field they mean. Words may come in a different order than the name ("field 1 grandmas" = "Grandma's Field 1"), and any number in the name must match the number they said. Pick the exact name from the list, or "" if none fits, which activity it is (one of: ${TYPE_IDS.join(", ")}), and the date (YYYY-MM-DD; "yesterday" means the day before today; today if not said).
Return ONLY raw JSON, no markdown: {"field":"","type":"","date":"","notes":""}
"notes" is the farmer's words tidied into one or two plain sentences, keeping every product, rate, amount, tank mix name and observation.`;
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
  let aiField = j.field ? (fields.find(f => norm(f.name) === norm(j.field)) || matchField(j.field, fields)) : null;
  // If the farmer's own words point more clearly at another field than the
  // AI's pick, go with the words.
  const localField = fields.find(f => f.id === local.fieldId);
  if (localField && (!aiField || scoreField(transcript, localField.name) > scoreField(transcript, aiField.name))) aiField = localField;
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
