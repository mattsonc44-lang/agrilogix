import { useState } from "react";
import { csvEscape, parseCSV, downloadTextFile } from "../../../../core/csv.js";
import { FIREBASE_URL } from "../../../../core/config.js";
import { apBase } from "../../utils.js";

// ── CSV helpers for the APH field-mapping export/re-import ────────────────────────────────
// Crop-insurance units frequently don't line up 1:1 with how a farm actually names/splits its
// fields (insurance groups by legal description, farmers think in terms of "the home quarter").
// Instead of forcing every mismatch through the in-browser dropdown, ImportAPHModal can export
// the parsed units to a CSV, let the user fix the mapping in a spreadsheet, and read it back.
// CSV encode/decode moved to core/csv.js (shared, unit-tested) — imported at
// the top of this file.

// ── APH Import Modal ──────────────────────────────────────────────────────────
export function ImportAPHModal({ tenantId, token, farmId, fields, onClose, onImported, onCreateField, onUpdateField }) {
  const [stage, setStage] = useState("upload"); // upload | converting | parsing | review | saving | done
  const [error, setError] = useState("");
  const [parsed, setParsed] = useState(null);   // merged Claude output across all batches
  const [matches, setMatches] = useState({});   // unitIndex → fieldId, or "NEW:<groupKey>" for a pending new field
  const [pageProgress, setPageProgress] = useState({ done: 0, total: 0 });
  const [batchProgress, setBatchProgress] = useState({ done: 0, total: 0 });
  // Per-unit-index override of the crop insurance unit number, filled in from a mapping CSV's
  // "Insurance Unit" column (editable there). Falls back to whatever Claude read off the PDF
  // itself (unit.unitNumber) when there's no override — see unitNumberFor() below.
  const [unitOverrides, setUnitOverrides] = useState({});
  // Drafts for fields the user chose to create fresh from this PDF instead of matching to an
  // existing one — keyed by groupKeyOf(unit.fieldName). Nothing is written to Firebase until
  // Import is clicked (matches the rest of this modal — Cancel never leaves a stray field behind).
  const [newFieldDrafts, setNewFieldDrafts] = useState({}); // groupKey → {common, acres, legal}

  const MAX_PAGES = 60;           // generous hard cap — batching means page count itself isn't the constraint
  const MAX_BATCH_BYTES = 1.6e6;  // small enough that each batch also finishes well inside the function timeout, not just the payload size limit

  // Load PDF.js from CDN once, reused across uploads
  const loadPdfJs = () => new Promise((resolve, reject) => {
    if (window.pdfjsLib) { resolve(window.pdfjsLib); return; }
    const existing = document.getElementById("pdfjs-lib");
    if (existing) { existing.addEventListener("load", () => resolve(window.pdfjsLib)); return; }
    const s = document.createElement("script");
    s.id = "pdfjs-lib";
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(window.pdfjsLib);
    };
    s.onerror = () => reject(new Error("Could not load PDF reader — check your connection and try again"));
    document.head.appendChild(s);
  });

  // Render every PDF page (up to MAX_PAGES) to a compressed JPEG (base64, no data: prefix).
  const pdfToImages = async (file) => {
    const pdfjsLib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const pageCap = Math.min(pdf.numPages, MAX_PAGES);
    setPageProgress({ done: 0, total: pageCap });
    const images = [];
    for (let i = 1; i <= pageCap; i++) {
      const page = await pdf.getPage(i);
      // Start at a sharp scale, but back off if a page comes out unexpectedly large
      let base64 = null;
      for (const scale of [2.0, 1.5, 1.0]) {
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        base64 = await new Promise((res) => {
          canvas.toBlob((blob) => {
            const r = new FileReader();
            r.onload = () => res(r.result.split(",")[1]);
            r.readAsDataURL(blob);
          }, "image/jpeg", 0.75);
        });
        if (base64.length < 700000 || scale === 1.0) break; // ~700KB base64 per page budget
      }
      images.push(base64);
      setPageProgress({ done: i, total: pageCap });
    }
    return { images, truncated: pdf.numPages > MAX_PAGES, totalPages: pdf.numPages };
  };

  // Group page images into batches that each stay under the per-request byte budget.
  const chunkIntoBatches = (images) => {
    const batches = [];
    let current = [], currentBytes = 0;
    for (const img of images) {
      if (current.length && currentBytes + img.length > MAX_BATCH_BYTES) {
        batches.push(current);
        current = []; currentBytes = 0;
      }
      current.push(img); currentBytes += img.length;
    }
    if (current.length) batches.push(current);
    return batches;
  };

  // A farm/field commonly has several insurance units (one per crop it's grown), each
  // extracted with its own fieldName. Group them by the part of fieldName before any "|"
  // so a single match on the review screen can apply to every crop-unit on that same ground.
  const groupKeyOf = (fieldName) => (fieldName || "").toLowerCase().trim().split("|")[0].trim();

  // Merge units across batches — a field's history can span a page boundary between
  // two batches, so combine by field+crop instead of just concatenating.
  const mergeUnits = (acc, newUnits) => {
    const keyOf = (u) => `${(u.fieldName||"").toLowerCase().trim()}|${(u.crop||"").toLowerCase().trim()}`;
    (newUnits||[]).forEach(nu => {
      const existing = acc.find(u => keyOf(u) === keyOf(nu));
      if (existing) {
        const byYear = {};
        [...(existing.years||[]), ...(nu.years||[])].forEach(y => { byYear[y.year] = y; });
        existing.years = Object.values(byYear).sort((a,b)=>a.year-b.year);
        existing.aphYield = existing.aphYield ?? nu.aphYield;
        existing.aphYears = existing.aphYears ?? nu.aphYears;
        existing.priceElection = existing.priceElection ?? nu.priceElection;
      } else {
        acc.push({ ...nu });
      }
    });
    return acc;
  };

  const DB = FIREBASE_URL;

  // aph-parse now runs as a Netlify Background Function (15-min budget instead of ~26s),
  // which means it can't return a response directly — each batch call just gets accepted
  // (202) and the real work happens async, writing its result to Firebase. We poll there
  // until every batch for this job has reported done/error.
  const pollJob = async (jobId, totalBatches) => {
    const POLL_MS = 3000;
    const MAX_WAIT_MS = 12 * 60 * 1000; // background functions get ~15 min; leave headroom
    const start = Date.now();
    while (true) {
      if (Date.now() - start > MAX_WAIT_MS) {
        throw new Error("Import timed out — the document may be too large or complex. Try a smaller PDF.");
      }
      const res = await fetch(`${DB}/tenants/${tenantId}/aphJobs/${jobId}/batches.json?auth=${token}`);
      const batches = (await res.json()) || {};
      const doneCount = Object.keys(batches).filter(k => batches[k]?.result?.status === "done" || batches[k]?.result?.status === "error").length;
      setBatchProgress({ done: doneCount, total: totalBatches });
      if (doneCount >= totalBatches) return batches;
      await new Promise(r => setTimeout(r, POLL_MS));
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(""); setStage("converting");
    try {
      const { images, truncated, totalPages } = await pdfToImages(file);
      if (images.length === 0) throw new Error("Could not process any pages from this PDF");
      if (truncated) setError(`Note: PDF has ${totalPages} pages — only the first ${MAX_PAGES} were processed.`);

      const batches = chunkIntoBatches(images);
      setBatchProgress({ done: 0, total: batches.length });
      setStage("parsing");

      const jobId = `aph_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;

      // Background-function invocations are capped around 256KB — far too small for a
      // batch of page images — so we PUT each batch's images to Firebase first (a plain
      // HTTPS write, no such limit) and then trigger the background function with just a
      // small pointer. The function reads the images back out of Firebase itself.
      for (let b = 0; b < batches.length; b++) {
        await fetch(`${DB}/tenants/${tenantId}/aphJobs/${jobId}/batches/${b}/input.json?auth=${token}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(batches[b])
        });
        fetch("/.netlify/functions/aph-parse-background", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
          body: JSON.stringify({ tenantId, jobId, batchIndex: b })
        }).catch(err => console.error(`[APH import] failed to enqueue batch ${b+1}:`, err.message));
        // Small stagger so we don't fire a burst of concurrent Claude calls at once.
        if (b < batches.length - 1) await new Promise(r => setTimeout(r, 400));
      }

      const results = await pollJob(jobId, batches.length);

      let mergedUnits = [];
      let insured = "", county = "";
      const failedBatches = [];
      for (let b = 0; b < batches.length; b++) {
        const result = results[b]?.result;
        if (!result || result.status === "error") {
          const errMsg = result?.error || "No result returned — the batch may not have completed";
          console.error(`[APH import] batch ${b+1}/${batches.length} failed:`, errMsg);
          if (result?.raw) console.error(`[APH import] raw Claude response for batch ${b+1}:`, result.raw);
          // Don't let one bad/empty batch (often just a boilerplate or blank page) abort the
          // whole import — keep going and merge whatever the other batches found.
          failedBatches.push(b + 1);
          continue;
        }
        const data = result.data || {};
        mergedUnits = mergeUnits(mergedUnits, data.units);
        insured = insured || data.insured || "";
        county = county || data.county || "";
      }

      // Clean up the job node now that we've read the results — no need to keep it around.
      fetch(`${DB}/tenants/${tenantId}/aphJobs/${jobId}.json?auth=${token}`, { method: "DELETE" }).catch(()=>{});

      if (!mergedUnits.length) {
        throw new Error(failedBatches.length
          ? `No APH units found — batch${failedBatches.length > 1 ? "es" : ""} ${failedBatches.join(", ")} of ${batches.length} failed to process. Check the file and try again.`
          : "No APH units found in PDF — check the file and try again");
      }
      if (failedBatches.length) {
        setError(`Note: batch${failedBatches.length > 1 ? "es" : ""} ${failedBatches.join(", ")} of ${batches.length} couldn't be read (often just boilerplate or blank pages) — proceeding with the data found in the rest.`);
      }
      const data = { insured, county, units: mergedUnits };
      setParsed(data);

      // A field typically has a separate insurance unit per crop it's grown (Winter Wheat,
      // Spring Wheat, Barley, Mustard...), so a single field can produce a dozen+ rows here.
      // Match once per farm/field group instead of once per row — every unit sharing the same
      // fieldName gets the same match automatically. A mapping saved from a previous import
      // (aphFieldMap) takes priority, so a farm you've already matched needs no re-matching
      // on future imports.
      const savedFieldMap = await fetch(
        `${DB}/${apBase(tenantId,farmId)}/aphFieldMap.json?auth=${token}`
      ).then(r => r.json()).catch(() => null) || {};

      const groupMatch = {}; // groupKey -> fieldId
      (data.units || []).forEach(unit => {
        const key = groupKeyOf(unit.fieldName);
        if (!key || groupMatch[key]) return;
        if (savedFieldMap[key]) { groupMatch[key] = savedFieldMap[key]; return; }
        let match = fields.find(f => f.common?.toLowerCase() === key);
        if (!match) match = fields.find(f =>
          key.includes(f.common?.toLowerCase()) || f.common?.toLowerCase().includes(key)
        );
        if (match) groupMatch[key] = match.id;
      });
      const auto = {};
      (data.units || []).forEach((unit, i) => { auto[i] = groupMatch[groupKeyOf(unit.fieldName)] || ""; });
      setMatches(auto);
      setStage("review");
    } catch (err) { setError(err.message); setStage("upload"); }
  };

  const matchedCount = Object.values(matches).filter(Boolean).length;

  // The crop insurance unit number for a parsed row — a mapping CSV's "Insurance Unit" column
  // (if edited) wins, otherwise whatever Claude read directly off the PDF for that unit.
  const unitNumberFor = (idx) => (unitOverrides[idx] ?? parsed?.units?.[idx]?.unitNumber ?? "").trim();

  // ── Export the parsed units to CSV so the field mapping can be fixed in a spreadsheet ────
  // Only the mapping (and insurance unit number) is editable here — the yield/production
  // history from the PDF is left alone and re-attached by _unit index on import, so nothing
  // about the parsed data itself can drift out of sync.
  const exportMappingCSV = () => {
    const headers = ["_unit", "APH Field Name", "Legal", "Crop", "Years", "APH Yield", "Insurance Unit", "Match To", "Acres"];
    const rows = (parsed.units || []).map((u, i) => {
      const ys = u.years || [];
      const yearRange = ys.length ? `${Math.min(...ys.map(y => y.year))}-${Math.max(...ys.map(y => y.year))}` : "";
      const latestAcres = [...ys].sort((a, b) => b.year - a.year)[0]?.acres ?? "";
      // Pre-fill Match To with whatever's already matched in-browser (existing field name, or
      // the new-field draft name), so exporting after some manual matching doesn't lose it.
      const m = matches[i];
      let matchTo = "";
      if (m && !String(m).startsWith("NEW:")) matchTo = fields.find(f => f.id === m)?.common || "";
      else if (m) matchTo = newFieldDrafts[String(m).slice(4)]?.common || "";
      return [i, u.fieldName || "", u.legal || "", u.crop || "", yearRange, u.aphYield ?? "", unitNumberFor(i), matchTo, latestAcres];
    });
    // Sort by legal description (natural/numeric-aware, so "9-31N-5E" sorts before "16-31N-5E")
    // so units on the same section land next to each other when reviewing in a spreadsheet.
    // _unit stays intact as the real join key, so row order here has no effect on re-import.
    rows.sort((a, b) => String(a[2]).localeCompare(String(b[2]), undefined, { numeric: true, sensitivity: "base" }));
    const csv = [headers, ...rows].map(r => r.map(csvEscape).join(",")).join("\n");
    downloadTextFile(`aph-field-mapping-${(parsed.insured || "import").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`, csv);
  };

  // ── Read a mapped CSV back and resolve "Match To" into matches/newFieldDrafts ───────────
  // Existing-field matches are exact (case-insensitive) name lookups against `fields`. Any
  // other text creates a new field — grouped by the *target name itself* (not the original
  // PDF grouping), since the whole point of the spreadsheet round-trip is letting the user
  // split or merge units differently than the insurance company grouped them.
  const importMappingCSV = async (file) => {
    setError("");
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      const nextMatches = {};
      const nextDrafts = {};
      const nextOverrides = {};
      let unresolved = 0;
      rows.forEach(row => {
        const idx = parseInt(row["_unit"], 10);
        if (Number.isNaN(idx) || !parsed.units[idx]) return;
        if ("Insurance Unit" in row) nextOverrides[idx] = row["Insurance Unit"] || "";
        const target = (row["Match To"] || "").trim();
        if (!target) { nextMatches[idx] = ""; return; }
        const existing = fields.find(f => (f.common || "").toLowerCase() === target.toLowerCase());
        if (existing) {
          nextMatches[idx] = existing.id;
        } else {
          const draftKey = target.toLowerCase();
          nextMatches[idx] = `NEW:${draftKey}`;
          nextDrafts[draftKey] = nextDrafts[draftKey] || {
            common: target,
            acres: row["Acres"] || "",
            legal: parsed.units[idx].legal || "",
          };
          unresolved++;
        }
      });
      setMatches(m => ({ ...m, ...nextMatches }));
      setNewFieldDrafts(d => ({ ...d, ...nextDrafts }));
      setUnitOverrides(o => ({ ...o, ...nextOverrides }));
      if (unresolved > 0) {
        setError(`Mapped CSV loaded — ${unresolved} row${unresolved !== 1 ? "s" : ""} will create new field${unresolved !== 1 ? "s" : ""}. Review below before importing.`);
      }
    } catch (err) {
      setError("Could not read that CSV — " + err.message);
    }
  };

  const handleSave = async () => {
    setStage("saving");
    try {
      // Materialize any "create new field" selections into real fields first. This is the
      // only place this modal actually creates fields — everything up to now was just local
      // draft state, so Cancel never leaves an orphan field behind. Reuses AgriPlan's own
      // addField (passed in as onCreateField) so new fields sync to FieldLog exactly the way
      // manually-added fields do.
      const newGroupKeys = [...new Set(
        Object.values(matches).filter(v => typeof v === "string" && v.startsWith("NEW:")).map(v => v.slice(4))
      )];
      const createdByGroup = {};
      const actuallyCreatedIds = new Set(); // only fields genuinely created here — not redirected below
      for (const key of newGroupKeys) {
        const draft = newFieldDrafts[key] || {};
        if (!draft.common || !draft.common.trim()) {
          throw new Error(`Enter a name for the new field (currently "${key}")`);
        }
        const trimmedName = draft.common.trim();
        // A repeat import (or just picking "+ Create new field..." out of habit instead of
        // scrolling to find it in the dropdown) can easily end up naming a "new" field the same
        // as one that already exists. Since aphData is keyed by field NAME, not id, a true
        // duplicate would silently share that name's aphData bucket with the original field —
        // which is exactly what caused a stray crop entry to keep reappearing no matter how
        // many times a field was "re-imported": each import was quietly creating another
        // same-named field instead of updating the one already there. Redirect to the existing
        // field instead of creating a duplicate.
        // Check both the existing fields list AND anything already created earlier in this
        // same import (two drafts typed with the same name shouldn't produce two fields either).
        const collision = [...fields, ...Object.values(createdByGroup)]
          .find(f => (f.common || "").trim().toLowerCase() === trimmedName.toLowerCase());
        if (collision) {
          createdByGroup[key] = collision;
          continue;
        }
        // Which units actually resolved to this draft — keyed by the match value itself (not
        // groupKeyOf), since a mapping CSV can group units by whatever name the user typed,
        // independent of how the PDF originally grouped them.
        const unitsInGroup = (parsed.units || [])
          .map((u, idx) => ({ u, idx }))
          .filter(({ idx }) => matches[idx] === `NEW:${key}`);
        const groupCrops = [...new Set(unitsInGroup.map(({ u }) => u.crop).filter(Boolean))];
        // Build this field's insuranceUnits from whatever unit number(s) the PDF (or a mapping
        // CSV override) carries for its rows — a field can end up with more than one insurance
        // unit if, say, its Winter Wheat and Spring Wheat units were merged into it here.
        const insuranceUnitsByName = {};
        unitsInGroup.forEach(({ u, idx }) => {
          const num = unitNumberFor(idx);
          if (!num) return;
          const ys = [...(u.years || [])].sort((a, b) => b.year - a.year);
          insuranceUnitsByName[num] = { name: num, acres: ys[0]?.acres ?? 0 };
        });
        createdByGroup[key] = onCreateField({
          common: trimmedName, farm: "", entity: "",
          legal: draft.legal || "", fieldNum: "", acres: +draft.acres || 0, crop: "",
          eligibleCrops: groupCrops,
          income: { bushelGuarantee:0, priceGuarantee:0, bushelProjection:0, currentPrice:0 },
          expenseOverrides: {},
          landlord: "", sharePercent: 100,
          insuranceType: "APH", coverageLevel: 80, insuredAcres: +draft.acres || 0,
          insuranceUnits: Object.values(insuranceUnitsByName),
        });
        actuallyCreatedIds.add(createdByGroup[key].id);
      }
      // Resolve every "NEW:<key>" match to the real field id just created (or the existing field
      // it collided with), and keep a combined fields list (prop + freshly created) so the
      // lookups below find them regardless.
      const resolvedMatches = {};
      Object.entries(matches).forEach(([i, v]) => {
        resolvedMatches[i] = (typeof v === "string" && v.startsWith("NEW:"))
          ? (createdByGroup[v.slice(4)]?.id || "")
          : v;
      });
      const allFields = [...fields, ...Object.values(createdByGroup)];

      // Merge insurance unit numbers AND eligible crops into any EXISTING matched field too —
      // that includes fields matched normally from the dropdown, and any "new" field redirected
      // above because it collided with an existing name. Additive only, via the same
      // updateField path every other AgriPlan edit goes through (local state + the app's normal
      // autosave), never a raw Firebase PUT from in here. Never removes or overwrites anything
      // already on the field.
      if (onUpdateField) {
        const addsByField = {}; // fieldId -> { units: {unitName -> {name,acres}}, crops: Set }
        (parsed.units || []).forEach((u, idx) => {
          const fieldId = resolvedMatches[idx];
          if (!fieldId || actuallyCreatedIds.has(fieldId)) return;
          const field = allFields.find(f => f.id === fieldId);
          if (!field) return;
          addsByField[fieldId] = addsByField[fieldId] || { units: {}, crops: new Set() };
          const num = unitNumberFor(idx);
          if (num) {
            const already = (field.insuranceUnits || []).some(
              eu => (typeof eu === "string" ? eu : eu?.name) === num
            );
            if (!already) {
              const ys = [...(u.years || [])].sort((a, b) => b.year - a.year);
              addsByField[fieldId].units[num] = { name: num, acres: ys[0]?.acres ?? 0 };
            }
          }
          if (u.crop && !(field.eligibleCrops || []).includes(u.crop)) {
            addsByField[fieldId].crops.add(u.crop);
          }
        });
        Object.entries(addsByField).forEach(([fieldId, adds]) => {
          const field = fields.find(f => f.id === fieldId);
          if (!field) return;
          const upd = {};
          if (Object.keys(adds.units).length > 0) {
            upd.insuranceUnits = [...(field.insuranceUnits || []), ...Object.values(adds.units)];
          }
          if (adds.crops.size > 0) {
            upd.eligibleCrops = [...(field.eligibleCrops || []), ...adds.crops];
          }
          if (Object.keys(upd).length > 0) onUpdateField(fieldId, upd);
        });
      }

      // Merge into whatever APH data already exists rather than replacing it outright —
      // aphData.json is a single node, and a PUT overwrites the whole thing. Importing a
      // second PDF covering different fields must not erase the first import's data, so we
      // fetch what's there now and only touch the field+crop combos this import matched.
      const existingAphData = await fetch(
        `${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphData.json?auth=${token}`
      ).then(r => r.json()).catch(() => ({}));

      // Build aphData: { [fieldCommon]: { [crop]: { years: {[year]: {acres, yield, production}}, aphYield, aphYears } } }
      const aphData = { ...(existingAphData || {}) };
      (parsed.units || []).forEach((unit, i) => {
        const fieldId = resolvedMatches[i]; if (!fieldId) return;
        const field = allFields.find(f => f.id === fieldId); if (!field) return;
        const key = field.common;
        const crop = unit.crop;
        aphData[key] = { ...(aphData[key] || {}) };
        const existingCrop = aphData[key][crop];
        aphData[key][crop] = {
          years: { ...(existingCrop?.years || {}) },
          aphYield: unit.aphYield,
          aphYears: unit.aphYears,
        };
        (unit.years || []).forEach(y => {
          // A year with 0 acres means this crop was NOT grown on this unit that year — the
          // source APH document marks these rows "Z, Zero Acres" (a different unit/crop was
          // grown there instead, or it was fallow). Including them here would make this crop
          // incorrectly show up in the field's rotation history for years it wasn't planted.
          if (!y.acres) return;
          aphData[key][crop].years[String(y.year)] = { acres: y.acres, yield: y.yield, production: y.production };
        });
      });
      const url = `${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphData.json?auth=${token}`;
      const res = await fetch(url, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(aphData)
      });
      if (!res.ok) throw new Error(`Firebase save failed: ${res.status}`);

      // Extract price elections and save to cropPrices (insurance price only — not projected sell)
      const priceUpdates = {};
      (parsed.units || []).forEach((unit, i) => {
        const fieldId = resolvedMatches[i]; if(!fieldId) return;
        const crop = unit.crop;
        if(crop && unit.priceElection > 0) {
          if(!priceUpdates[crop] || unit.priceElection > priceUpdates[crop].priceGuar) {
            priceUpdates[crop] = { priceGuar: unit.priceElection };
          }
        }
      });
      if(Object.keys(priceUpdates).length > 0) {
        // Merge with existing cropPrices (don't overwrite projected sell prices)
        const existingPrices = await fetch(
          `${FIREBASE_URL}/${apBase(tenantId,farmId)}/cropPrices.json?auth=${token}`
        ).then(r=>r.json()).catch(()=>({}));
        const merged = {...(existingPrices||{})};
        Object.entries(priceUpdates).forEach(([crop, {priceGuar}]) => {
          merged[crop] = { ...(merged[crop]||{}), priceGuar };
        });
        await fetch(
          `${FIREBASE_URL}/${apBase(tenantId,farmId)}/cropPrices.json?auth=${token}`,
          { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(merged) }
        ).catch(()=>{});
      }

      // Remember every farm-name → AgriPlan-field match from this import so future imports
      // (next year's APH PDF, a corrected re-import, etc.) auto-fill without re-matching.
      const fieldMapUpdates = {};
      (parsed.units || []).forEach((unit, i) => {
        const fieldId = resolvedMatches[i]; if (!fieldId) return;
        const key = groupKeyOf(unit.fieldName);
        if (key) fieldMapUpdates[key] = fieldId;
      });
      if (Object.keys(fieldMapUpdates).length > 0) {
        const existingFieldMap = await fetch(
          `${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphFieldMap.json?auth=${token}`
        ).then(r=>r.json()).catch(()=>({}));
        const mergedFieldMap = { ...(existingFieldMap||{}), ...fieldMapUpdates };
        await fetch(
          `${FIREBASE_URL}/${apBase(tenantId,farmId)}/aphFieldMap.json?auth=${token}`,
          { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(mergedFieldMap) }
        ).catch(()=>{});
      }

      onImported(aphData);
      setStage("done");
    } catch (err) { setError(err.message); setStage("review"); }
  };

  // z-index high enough to sit above the onboarding wizard's own overlay
  // (9000) when this modal is reused there — still the topmost thing within
  // AgriPlan's own normal usage either way.
  const overlay = { position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9500 };
  const box = { background:"#fff", borderRadius:12, padding:28, width:720, maxHeight:"85vh", overflowY:"auto", boxShadow:"0 20px 60px rgba(0,0,0,0.3)", border:"1px solid #ccdda0", fontFamily:"'Barlow',sans-serif" };
  const hdr = { fontFamily:"'Playfair Display',serif", fontSize:20, color:"#1a3010", marginBottom:4 };
  const sub = { fontSize:12, color:"#7a9260", marginBottom:20 };
  const btn = (bg, fg) => ({ background:bg, color:fg, border:"none", borderRadius:6, padding:"8px 20px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit" });

  return (
    <div style={overlay}>
      <div style={box}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
          <div>
            <div style={hdr}>📥 Import APH Data</div>
            <div style={sub}>Upload your Actual Production History PDF from your crop insurance agent</div>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"1px solid #ccdda0", borderRadius:6, padding:"4px 12px", cursor:"pointer", color:"#7a9260", fontSize:13 }}>✕</button>
        </div>

        {error && <div style={{ background:"#fff0f0", border:"1px solid #e08080", borderRadius:6, padding:"8px 12px", marginBottom:12, fontSize:12, color:"#c02020" }}>⚠ {error}</div>}

        {stage === "upload" && (
          <div style={{ textAlign:"center", padding:"40px 20px", border:"2px dashed #b8d09a", borderRadius:8, background:"#f8fbf5" }}>
            <div style={{ fontSize:40, marginBottom:12 }}>📄</div>
            <div style={{ fontSize:14, color:"#3a6020", marginBottom:16, fontWeight:600 }}>Select your APH PDF</div>
            <div style={{ fontSize:12, color:"#7a9260", marginBottom:20 }}>PDF from your crop insurance agent — covers 10 years of yield history per field unit</div>
            <label style={{ ...btn("#2a7a18","#fff"), display:"inline-block", cursor:"pointer" }}>
              Choose PDF
              <input type="file" accept="application/pdf,.pdf" onChange={handleFile} style={{ display:"none" }} />
            </label>
          </div>
        )}

        {stage === "converting" && (
          <div style={{ textAlign:"center", padding:"60px 20px" }}>
            <div style={{ fontSize:36, marginBottom:16, animation:"spin 1.5s linear infinite" }}>📄</div>
            <div style={{ fontSize:14, color:"#3a6020", fontWeight:600 }}>Preparing PDF...</div>
            <div style={{ fontSize:12, color:"#7a9260", marginTop:8 }}>
              {pageProgress.total > 0 ? `Converting page ${pageProgress.done} of ${pageProgress.total}` : "Loading PDF reader..."}
            </div>
          </div>
        )}

        {stage === "parsing" && (
          <div style={{ textAlign:"center", padding:"60px 20px" }}>
            <div style={{ fontSize:36, marginBottom:16, animation:"spin 1.5s linear infinite" }}>⏳</div>
            <div style={{ fontSize:14, color:"#3a6020", fontWeight:600 }}>Reading APH data...</div>
            <div style={{ fontSize:12, color:"#7a9260", marginTop:8 }}>
              {batchProgress.total > 1
                ? `Processing batch ${Math.min(batchProgress.done+1, batchProgress.total)} of ${batchProgress.total} — large document, splitting into multiple requests`
                : "Claude is extracting field units, crops, and yield history from your PDF"}
            </div>
          </div>
        )}

        {stage === "review" && parsed && (
          <>
            <div style={{ background:"#f0f8e8", border:"1px solid #a8d880", borderRadius:6, padding:"8px 14px", marginBottom:10, fontSize:12, color:"#2a6010" }}>
              Found <strong>{parsed.units?.length}</strong> field unit{parsed.units?.length !== 1 ? "s" : ""} for <strong>{parsed.insured || "Unknown"}</strong>
              {parsed.county ? ` — ${parsed.county}` : ""}.
              {" "}<strong>{matchedCount}</strong> matched to AgriPlan fields.
            </div>
            <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:16 }}>
              <span style={{ fontSize:11, color:"#7a9260" }}>
                Insurance units often don't line up with your field names — match below, or fix it in a spreadsheet:
              </span>
              <button onClick={exportMappingCSV} style={{ background:"#f8fbf5", border:"1px solid #b8d09a", borderRadius:4, padding:"4px 10px", fontSize:11, color:"#3a6020", cursor:"pointer", whiteSpace:"nowrap" }}>
                ⬇ Export mapping CSV
              </button>
              <label style={{ background:"#f8fbf5", border:"1px solid #b8d09a", borderRadius:4, padding:"4px 10px", fontSize:11, color:"#3a6020", cursor:"pointer", whiteSpace:"nowrap" }}>
                ⬆ Import mapped CSV
                <input type="file" accept=".csv,text/csv" style={{ display:"none" }}
                  onChange={e => { const f = e.target.files?.[0]; if (f) importMappingCSV(f); e.target.value = ""; }} />
              </label>
            </div>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12, marginBottom:16 }}>
              <thead>
                <tr style={{ background:"#1e3a18", color:"#c8e8a0" }}>
                  {["APH Field Name","Crop","Years","APH Yield","↔ Match to AgriPlan Field"].map(h => (
                    <th key={h} style={{ padding:"6px 10px", textAlign:"left", fontSize:10, textTransform:"uppercase", letterSpacing:0.6 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(parsed.units || []).map((unit, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? "#f6f9f0" : "#fff", borderBottom:"1px solid #e0eccc" }}>
                    <td style={{ padding:"6px 10px", color:"#1a3010", fontWeight:600 }}>{unit.fieldName || "—"}{unit.legal ? <div style={{ fontSize:10, color:"#7a9260", fontWeight:400 }}>{unit.legal}</div> : null}</td>
                    <td style={{ padding:"6px 10px" }}>
                      <span style={{ background:"#d4ecc0", color:"#1a4010", padding:"1px 7px", borderRadius:3, fontSize:11, fontWeight:600 }}>{unit.crop || "—"}</span>
                    </td>
                    <td style={{ padding:"6px 10px", color:"#527a38", fontFamily:"'IBM Plex Mono',monospace", fontSize:11 }}>
                      {unit.years?.length || 0} yrs
                      <div style={{ fontSize:10, color:"#8a9a70" }}>
                        {unit.years?.length ? `${Math.min(...unit.years.map(y=>y.year))}–${Math.max(...unit.years.map(y=>y.year))}` : ""}
                      </div>
                    </td>
                    <td style={{ padding:"6px 10px", fontFamily:"'IBM Plex Mono',monospace", fontSize:11, color:"#2a6010", fontWeight:600 }}>
                      {unit.aphYield ? `${unit.aphYield} bu/ac` : "—"}
                    </td>
                    <td style={{ padding:"6px 10px" }}>
                      {(() => {
                        const groupKey = groupKeyOf(unit.fieldName);
                        const m = matches[i] || "";
                        // "NEW:<key>" can come from either the in-browser dropdown (keyed by the
                        // PDF's own field-name grouping) or an imported mapping CSV (keyed by
                        // whatever name the user typed in "Match To") — handle both the same way.
                        const isNew = typeof m === "string" && m.startsWith("NEW:");
                        const newKey = isNew ? m.slice(4) : null;
                        const draft = isNew ? (newFieldDrafts[newKey] || { common: "", acres: "" }) : null;
                        const updDraft = (k, v) => setNewFieldDrafts(d => ({ ...d, [newKey]: { ...(d[newKey]||{}), [k]: v } }));
                        const siblingCount = (parsed.units || []).filter(u => groupKeyOf(u.fieldName) === groupKey).length;
                        return (
                          <>
                            <select
                              value={isNew ? `NEW:${newKey}` : m}
                              onChange={e => {
                                const val = e.target.value;
                                // Applying a match here also applies it to every other row sharing
                                // this same farm/field name — no need to re-pick it for each crop.
                                setMatches(mm => {
                                  const next = { ...mm };
                                  (parsed.units || []).forEach((u, j) => { if (groupKeyOf(u.fieldName) === groupKey) next[j] = val; });
                                  return next;
                                });
                                if (val === `NEW:${groupKey}`) {
                                  // Seed the draft from the PDF's own data the first time this
                                  // group is set to "create new" — editable below.
                                  setNewFieldDrafts(d => (d[groupKey] ? d : {
                                    ...d,
                                    [groupKey]: {
                                      common: (unit.fieldName || groupKey).split("|")[0].trim(),
                                      acres: (() => {
                                        const ys = [...(unit.years || [])].sort((a, b) => b.year - a.year);
                                        return ys[0]?.acres ?? "";
                                      })(),
                                      legal: unit.legal || "",
                                    },
                                  }));
                                }
                              }}
                              style={{ width:"100%", border:"1px solid #b8d09a", borderRadius:4, padding:"4px 6px", fontSize:11, background:"#f8fbf5", color:"#1a3010" }}>
                              <option value="">— skip —</option>
                              {[...fields].sort((a,b)=>(a.common||"").localeCompare(b.common||"",undefined,{numeric:true,sensitivity:"base"})).map(f => <option key={f.id} value={f.id}>{f.common}{f.fieldNum ? ` #${f.fieldNum}` : ""}</option>)}
                              <option value={`NEW:${groupKey}`}>+ Create new field…</option>
                              {isNew && newKey !== groupKey && <option value={`NEW:${newKey}`}>🆕 {draft?.common || newKey} (from mapping CSV)</option>}
                            </select>
                            {siblingCount > 1 && !isNew && (
                              <div style={{ fontSize:9, color:"#8a9a70", marginTop:2 }}>applies to {siblingCount} rows for this field</div>
                            )}
                            {isNew && (
                              <div style={{ marginTop:6, padding:8, background:"#fffbe8", border:"1px solid #e0d090", borderRadius:4, display:"flex", flexDirection:"column", gap:4 }}>
                                <input value={draft.common} onChange={e => updDraft("common", e.target.value)}
                                  placeholder="New field name" style={{ border:"1px solid #d8c880", borderRadius:3, padding:"3px 6px", fontSize:11 }} />
                                <input value={draft.acres} onChange={e => updDraft("acres", e.target.value)} type="number"
                                  placeholder="Acres" style={{ border:"1px solid #d8c880", borderRadius:3, padding:"3px 6px", fontSize:11 }} />
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button onClick={onClose} style={{ ...btn("#f8fbf5","#7a9260"), border:"1px solid #ccdda0" }}>Cancel</button>
              <button
                onClick={handleSave}
                disabled={matchedCount === 0}
                style={{ ...btn(matchedCount > 0 ? "#2a7a18" : "#aac890", "#fff") }}>
                Import {matchedCount} Field{matchedCount !== 1 ? "s" : ""}
              </button>
            </div>
          </>
        )}

        {stage === "saving" && (
          <div style={{ textAlign:"center", padding:"40px 20px" }}>
            <div style={{ fontSize:14, color:"#3a6020", fontWeight:600 }}>Saving to database...</div>
          </div>
        )}

        {stage === "done" && (
          <div style={{ textAlign:"center", padding:"40px 20px" }}>
            <div style={{ fontSize:40, marginBottom:12 }}>✅</div>
            <div style={{ fontSize:16, color:"#2a6010", fontWeight:700, marginBottom:8 }}>APH data imported!</div>
            <div style={{ fontSize:12, color:"#7a9260", marginBottom:24 }}>
              {matchedCount} field unit{matchedCount !== 1 ? "s" : ""} imported. Crop Plan → Crop history is now available with crop rotation and yield data. Any price elections found in the PDF have been saved to 💲 Prices.
            </div>
            <button onClick={onClose} style={btn("#2a7a18","#fff")}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}
