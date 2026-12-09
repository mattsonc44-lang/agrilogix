// 🎤 Speak (Service Log) — "changed the oil and filter on the 4440 at 1520
// hours, two filters at 40 bucks from Brandt" → which machine, service record
// or to-do, and the form's fields. The AI does most of it; the local guess
// is the fallback when the AI can't be reached and the check on its
// machine pick (it must be a real one).
import { matchField, scoreField, guessDate } from "../home/voiceActivity.js";

export const SERVICE_TYPES = ["Oil Change", "Filter Replacement", "Tire Service", "Brake Service", "Hydraulic Service",
  "Belt/Chain Replacement", "Coolant Service", "Fuel System", "Battery/Electrical", "Inspection", "Repair", "Other"];

const TYPE_WORDS = [
  ["Oil Change", /\boil\b/],
  ["Filter Replacement", /\bfilters?\b/],
  ["Tire Service", /\b(tire|tyre|tires|tyres|flat)\b/],
  ["Brake Service", /\bbrakes?\b/],
  ["Hydraulic Service", /\bhydraulic/],
  ["Belt/Chain Replacement", /\b(belt|belts|chain|chains)\b/],
  ["Coolant Service", /\b(coolant|antifreeze|radiator)\b/],
  ["Fuel System", /\b(fuel|injector|injectors|diesel)\b/],
  ["Battery/Electrical", /\b(battery|batteries|electrical|wiring|alternator|starter|light|lights)\b/],
  ["Inspection", /\b(inspect|inspected|inspection|checked over|safety)\b/],
  ["Repair", /\b(fix|fixed|repair|repaired|replace|replaced|weld|welded)\b/],
];
const TODO_WORDS = /\b(need to|needs|need a|to do|todo|remind|should|have to|has to|got to|gotta|next time|before (seeding|harvest|spring)|later)\b/i;

export const vehicleLabel = v => [v.name, v.year, v.make, v.model].filter(Boolean).join(" ");

// Best machine for the words: by its name first, then by make/model.
export function matchVehicle(text, vehicles = []) {
  const byName = matchField(text, vehicles);
  if (byName) return byName;
  for (const pick of [v => v.model, v => [v.make, v.model].filter(Boolean).join(" ")]) {
    const alt = vehicles.map(v => ({ id: v.id, name: pick(v) || "", v })).filter(x => x.name);
    const hit = matchField(text, alt);
    if (hit) return hit.v;
  }
  return null;
}

export function guessServiceType(text) {
  const t = (text || "").toLowerCase();
  return TYPE_WORDS.find(([, re]) => re.test(t))?.[0] || "Other";
}

const num = s => {
  const m = String(s ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? m[0] : "";
};

export function localServiceParse(transcript, vehicles, now = new Date()) {
  const v = matchVehicle(transcript, vehicles);
  const text = (transcript || "").trim();
  const hrs = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(hours|hrs|hour|miles|mi|km)\b/i);
  const cost = text.match(/\$\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(dollars|bucks)\b/i);
  return {
    vehicleId: v?.id || null,
    kind: TODO_WORDS.test(text) ? "todo" : "service",
    record: {
      date: guessDate(text, now).slice(0, 10), type: guessServiceType(text),
      hours: hrs ? num(hrs[1]) : "", cost: cost ? num(cost[1] || cost[2]) : "", tech: "", notes: text, parts: [],
    },
    todo: { text, priority: "medium", dueDate: "" },
  };
}

export function buildServicePrompt(transcript, vehicles, now = new Date()) {
  const today = guessDate("", now).slice(0, 10);
  return `A farmer spoke this into their phone about their equipment:
"${transcript}"

Today is ${today}. Their equipment is:
${vehicles.map(v => `- ${vehicleLabel(v)}`).join("\n")}

Decide which machine they mean (words may be misheard or in a different order; pick the exact line from the list, or "" if none fits), and whether this is work already DONE ("service") or something that still NEEDS doing ("todo").
Return ONLY raw JSON, no markdown:
{"vehicle":"","kind":"service","date":"","type":"","hours":"","cost":"","tech":"","notes":"","parts":[{"desc":"","qty":"","unitCost":"","vendor":"","num":""}],"todoText":"","priority":"medium","dueDate":""}
- date / dueDate: YYYY-MM-DD ("yesterday" = the day before today); date is today if not said, dueDate "" if not said.
- type: one of ${SERVICE_TYPES.join(", ")}.
- hours: hour meter or odometer reading, number only. cost: total dollars for the job, number only, "" if not said.
- tech: who did the work, if said (e.g. "Self", a person, a dealer).
- parts: each part they mention, unitCost in dollars each (number only), qty number. [] if none.
- notes: their words tidied into one or two sentences, keeping every detail.
- todoText: for a todo, a short task line ("Replace front tires"). priority: high, medium or low (high if urgent / unsafe / down).`;
}

// AI reply + spoken words → what the forms need. Never trusts a machine
// the AI made up.
export function parseServiceReply(text, transcript, vehicles, now = new Date()) {
  const local = localServiceParse(transcript, vehicles, now);
  let j = null;
  try { const m = (text || "").match(/\{[\s\S]*\}/); j = m ? JSON.parse(m[0]) : null; } catch (_) { j = null; }
  if (!j) return local;
  const byLabel = j.vehicle ? vehicles.find(v => vehicleLabel(v).toLowerCase() === String(j.vehicle).toLowerCase().trim()) : null;
  let v = byLabel || (j.vehicle ? matchVehicle(j.vehicle, vehicles) : null);
  const localV = vehicles.find(x => x.id === local.vehicleId);
  if (localV && (!v || scoreField(transcript, localV.name) > scoreField(transcript, v.name))) v = localV;
  const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  const str = x => (typeof x === "string" ? x.trim() : x == null ? "" : String(x));
  const parts = (Array.isArray(j.parts) ? j.parts : []).filter(p => str(p?.desc)).map(p => ({
    desc: str(p.desc), qty: num(p.qty) || "1", unitCost: num(p.unitCost), vendor: str(p.vendor), num: str(p.num),
  }));
  const notes = str(j.notes) || local.record.notes;
  return {
    vehicleId: v?.id || null,
    kind: j.kind === "todo" ? "todo" : j.kind === "service" ? "service" : local.kind,
    record: {
      date: isDate(j.date) ? j.date : local.record.date,
      type: SERVICE_TYPES.includes(j.type) ? j.type : local.record.type,
      hours: num(j.hours) || local.record.hours,
      cost: num(j.cost) || local.record.cost,
      tech: str(j.tech),
      notes,
      parts,
    },
    todo: {
      text: str(j.todoText) || notes,
      priority: ["high", "medium", "low"].includes(j.priority) ? j.priority : "medium",
      dueDate: isDate(j.dueDate) ? j.dueDate : "",
    },
  };
}
