import { describe, it, expect } from "vitest";
import { applyPlanToYear, copyFieldForYear, findSameField } from "./planYear.js";

const thisYear = [
  { id: "a", common: "North 80", fieldNum: "1", acres: 80, crop: "Lentils", expenseOverrides: { seed: 30 } },
  { id: "b", common: "Home", fieldNum: "", acres: 160, crop: "Spring Wheat" },
  { id: "c", common: "New Ground", fieldNum: "", acres: 40, crop: "Flax" },
];

describe("next year's plan", () => {
  it("matches a field by name + number, then by name + acres", () => {
    expect(findSameField(thisYear, { common: "North 80", fieldNum: 1 }).id).toBe("a");
    expect(findSameField(thisYear, { common: "Home", fieldNum: "9", acres: 160.4 }).id).toBe("b");
    expect(findSameField(thisYear, { common: "Home", fieldNum: "9", acres: 120 })).toBe(null);
  });

  it("copies a field for a new year with a new id and no cost overrides", () => {
    const c = copyFieldForYear(thisYear[0], "Spring Wheat", 0);
    expect(c.id).not.toBe("a");
    expect(c.crop).toBe("Spring Wheat");
    expect(c.expenseOverrides).toEqual({});
    expect(c.acres).toBe(80);
    const ids = thisYear.map((f, i) => copyFieldForYear(f, "", i).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("changes only planned crops and adds fields next year doesn't have yet", () => {
    const nextYear = [
      { id: "x", common: "North 80", fieldNum: "1", acres: 80, crop: "" },
      { id: "y", common: "Home", fieldNum: "", acres: 160, crop: "Barley", expenseOverrides: { seed: 12 } },
    ];
    const out = applyPlanToYear(nextYear, [
      { common: "North 80", fieldNum: "1", acres: 80, crop: "Spring Wheat" },
      { common: "New Ground", fieldNum: "", acres: 40, crop: "Canola" },
    ], thisYear);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({ id: "x", crop: "Spring Wheat" });
    expect(out[1]).toEqual(nextYear[1]); // untouched, overrides kept
    expect(out[2]).toMatchObject({ common: "New Ground", crop: "Canola", expenseOverrides: {} });
  });
});
