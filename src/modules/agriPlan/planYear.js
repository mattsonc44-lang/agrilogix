// Matching fields across plan years. Field ids are regenerated when a year is
// copied forward, so a field is identified by its name + field number, falling
// back to name + acres (within 1 ac) when the number changed.
export function findSameField(list, entry) {
  if (!list || !entry) return null;
  const num = v => String(v ?? "").trim();
  return list.find(f => f.common === entry.common && num(f.fieldNum) === num(entry.fieldNum))
    || list.find(f => f.common === entry.common && Math.abs((+f.acres || 0) - (+entry.acres || 0)) < 1)
    || null;
}

// A copy of a field for a new plan year: new id, chosen crop, no per-field
// cost overrides (those belong to the year they were entered for).
export function copyFieldForYear(f, crop, i) {
  return { ...f, id: `f${Date.now()}_${i}_${Math.floor(Math.random() * 1e6)}`, crop: crop || "", expenseOverrides: {} };
}

// Apply [{common, fieldNum, acres, crop}] to next year's fields. Fields in the
// plan that next year doesn't have yet are added (copied from this year).
export function applyPlanToYear(nextFields, plan, thisYearFields) {
  const used = new Set();
  const updated = nextFields.map(f => {
    const p = plan.find(e => findSameField([f], e));
    if (!p) return f;
    used.add(p);
    return { ...f, crop: p.crop };
  });
  plan.filter(p => !used.has(p)).forEach((p, i) => {
    const src = findSameField(thisYearFields, p);
    if (src) updated.push(copyFieldForYear(src, p.crop, nextFields.length + i));
  });
  return updated;
}
