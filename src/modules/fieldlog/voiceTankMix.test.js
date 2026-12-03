import { describe, it, expect } from "vitest";
import { normalizeUnit, resolveChemical, findPreset, resolveTankMix } from "./voiceTankMix.js";

const products = {
  chemicals: [{ id: "c1", name: "Liberty 150", defaultRate: "1.35", unit: "L/ac" }, { id: "c2", name: "Heat LQ", unit: "fl oz/ac" }],
  tankMixPresets: [
    { id: "p1", name: "Burnoff Mix", waterVol: "10", purpose: "Pre-seed burnoff", chemicals: [{ id: "x", chemical: "Glyphosate (Roundup PowerMax)", oz: "0.67", unit: "L/ac" }] },
    { id: "p2", name: "Burnoff Mix Heavy", waterVol: "15", chemicals: [] },
  ],
};

describe("spoken tank mixes", () => {
  it("normalizes spoken units", () => {
    expect(normalizeUnit("litres")).toBe("L/ac");
    expect(normalizeUnit("mls per acre")).toBe("ml/ac");
    expect(normalizeUnit("fluid ounces")).toBe("fl oz/ac");
    expect(normalizeUnit("quarts per 100 gallons")).toBe("qt/100 gal");
    expect(normalizeUnit("grams")).toBe("g/ac");
    expect(normalizeUnit("L/ac")).toBe("L/ac");
    expect(normalizeUnit("")).toBe("");
  });

  it("matches my products first, then built-ins, else Other", () => {
    expect(resolveChemical("liberty", products.chemicals)).toEqual({ chemical: "Liberty 150" });
    expect(resolveChemical("centurion", products.chemicals)).toEqual({ chemical: "Centurion" });
    expect(resolveChemical("Roundup", products.chemicals).chemical).toMatch(/^Glyphosate/);
    expect(resolveChemical("Zidua", products.chemicals)).toEqual({ chemical: "Other", chemicalName: "Zidua" });
  });

  it("finds the longest preset name said", () => {
    expect(findPreset("sprayed with the burnoff mix heavy today", products.tankMixPresets).id).toBe("p2");
    expect(findPreset("sprayed burnoff mix", products.tankMixPresets).id).toBe("p1");
    expect(findPreset("sprayed liberty", products.tankMixPresets)).toBe(null);
  });

  it("starts from a named preset and adds or updates products said", () => {
    const r = resolveTankMix({ preset: "Burnoff Mix", tankMix: [{ chemical: "Heat", rate: "1", unit: "fl oz" }, { chemical: "Roundup", rate: "0.5", unit: "litres" }] }, "", products);
    expect(r.waterVol).toBe("10");
    expect(r.purpose).toBe("Pre-seed burnoff");
    expect(r.tankMix.map(c => [c.chemical, c.oz, c.unit])).toEqual([
      ["Glyphosate (Roundup PowerMax)", "0.5", "L/ac"],
      ["Heat LQ", "1", "fl oz/ac"],
    ]);
  });

  it("uses the preset from the words when the assistant is unreachable", () => {
    const r = resolveTankMix(null, "sprayed field 1 grandmas with the burnoff mix", products);
    expect(r.preset.id).toBe("p1");
    expect(r.tankMix).toHaveLength(1);
  });

  it("fills a saved product's default rate when none is said", () => {
    const r = resolveTankMix({ tankMix: [{ chemical: "Liberty", rate: "", unit: "" }], waterVol: "10 gal" }, "", products);
    expect(r.tankMix[0]).toMatchObject({ chemical: "Liberty 150", oz: "1.35", unit: "L/ac" });
    expect(r.waterVol).toBe("10");
  });
});
