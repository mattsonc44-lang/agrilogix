import { describe, it, expect } from "vitest";
import { matchField, guessType, guessDate, localParse, parseAiReply } from "./voiceActivity.js";

const fields = [
  { id: "f1", name: "North Flat" },
  { id: "f2", name: "North Flat East" },
  { id: "f3", name: "Home Quarter" },
  { id: "f4", name: "West 50s" },
];
const now = new Date("2026-06-10T14:30:00");

const farm = [
  { id: "m4", name: "Mike Field 4" },
  { id: "m1", name: "Mike Field 1" },
  { id: "g1", name: "Grandma's Field 1" },
  { id: "g2", name: "Grandmas 2" },
  { id: "h", name: "Home" },
];

describe("voice activity parsing", () => {
  it("matches names said in any order, with apostrophes and spoken numbers", () => {
    expect(matchField("field 1 grandmas", farm).id).toBe("g1");
    expect(matchField("sprayed grandma's field one", farm).id).toBe("g1");
    expect(matchField("grandmas two", farm).id).toBe("g2");
    expect(matchField("mike field four", farm).id).toBe("m4");
    expect(matchField("field 1", farm)).toBe(null); // ambiguous number alone
  });

  it("prefers the farmer's words over a wrong AI pick", () => {
    const r = parseAiReply('{"field":"Mike Field 4","type":"spraying","date":"","notes":"x"}', "sprayed field 1 grandmas", farm, now);
    expect(r.fieldId).toBe("g1");
  });

  it("matches the longest field name said", () => {
    expect(matchField("sprayed north flat east today", fields).id).toBe("f2");
    expect(matchField("sprayed north flat today", fields).id).toBe("f1");
    expect(matchField("checked the home place quarter", fields).id).toBe("f3");
    expect(matchField("nothing like any field", fields)).toBe(null);
  });

  it("guesses activity type and date", () => {
    expect(guessType("we seeded canola on west 50s")).toBe("seeding");
    expect(guessType("Sprayed Roundup at 1 litre")).toBe("spraying");
    expect(guessType("picked rock all afternoon")).toBe("rockPicking");
    expect(guessDate("did it yesterday", now)).toBe("2026-06-09T14:30");
    expect(guessDate("", now)).toBe("2026-06-10T14:30");
  });

  it("local parse fills what it can", () => {
    expect(localParse("Harvested home quarter yesterday", fields, now)).toEqual({
      fieldId: "f3", type: "harvest", date: "2026-06-09T14:30", notes: "Harvested home quarter yesterday",
    });
  });

  it("uses the AI answer but only real fields", () => {
    const t = "sprayed the west fifties with liberty";
    const r = parseAiReply('```json\n{"field":"West 50s","type":"spraying","date":"2026-06-08","notes":"Sprayed Liberty."}\n```', t, fields, now);
    expect(r).toEqual({ fieldId: "f4", type: "spraying", date: "2026-06-08T14:30", notes: "Sprayed Liberty." });
    const bad = parseAiReply('{"field":"Made Up Field","type":"dancing","date":"soon","notes":""}', "seeded north flat", fields, now);
    expect(bad).toEqual({ fieldId: "f1", type: "seeding", date: "2026-06-10T14:30", notes: "seeded north flat" });
    expect(parseAiReply("not json", "seeded north flat", fields, now).fieldId).toBe("f1");
  });
});
