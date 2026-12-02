import { describe, it, expect, beforeEach } from "vitest";
import { getCropProfitability } from "./calc.js";
import { ps } from "./planState.js";
import { usesFlatAcreData, isFlatAcreTenant, VIA_TERRA_FARM_ID } from "./farmData/flatAcre.js";

const FA = "Kya4wOKb5naH6ngRwoaKNuntJdw2_org";

describe("Flat Acre data is limited to Flat Acre's own farms", () => {
  it("usesFlatAcreData: only Flat Acre's account, main farm or Via Terra", () => {
    expect(isFlatAcreTenant(FA)).toBe(true);
    expect(usesFlatAcreData(FA, "default")).toBe(true);
    expect(usesFlatAcreData(FA, VIA_TERRA_FARM_ID)).toBe(true);
    expect(usesFlatAcreData(FA, "some_new_farm")).toBe(false);
    expect(usesFlatAcreData("other_org", "default")).toBe(false);
    expect(usesFlatAcreData(undefined, "default")).toBe(false);
  });

  describe("crop prices", () => {
    beforeEach(() => {
      Object.assign(ps, {
        isAgriLogixTenant: true, expRates: {}, cropRates: {}, cropPrices: null, fieldHistory: null,
        aphData: { "North 80": { "Spring Wheat": { aphYield: 50, aphYears: 4 } } },
      });
    });

    it("another farm with no prices entered gets $0 revenue, not Flat Acre's prices", () => {
      ps.flatAcreData = false;
      const r = getCropProfitability("Spring Wheat", 100, "North 80");
      expect(r.soldPrice).toBe(0);
      expect(r.priceGuar).toBe(0);
    });

    it("Flat Acre's farms still fall back to the built-in prices", () => {
      ps.flatAcreData = true;
      const r = getCropProfitability("Spring Wheat", 100, "North 80");
      expect(r.soldPrice).toBeGreaterThan(0);
      expect(r.priceGuar).toBeGreaterThan(0);
    });

    it("prices a farm enters itself are always used", () => {
      ps.flatAcreData = false;
      ps.cropPrices = { "Spring Wheat": { priceGuar: 6.5, projPrice: 7.25, coverageLevel: 80 } };
      const r = getCropProfitability("Spring Wheat", 100, "North 80");
      expect(r.soldPrice).toBe(7.25);
      expect(r.priceGuar).toBe(6.5);
      expect(r.buGuar).toBe(40);
    });
  });
});
