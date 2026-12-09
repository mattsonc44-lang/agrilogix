import { describe, it, expect } from "vitest";
import { matchVehicle, guessServiceType, localServiceParse, parseServiceReply } from "./voiceService.js";

const vehicles = [
  { id: "t1", name: "4440", make: "John Deere", model: "4440" },
  { id: "t2", name: "Big Red", make: "Case IH", model: "Steiger 580" },
  { id: "s1", name: "Semi 2", make: "Kenworth", model: "T800" },
  { id: "s2", name: "Semi 1", make: "Peterbilt", model: "379" },
];
const now = new Date("2026-06-10T14:30:00");

describe("spoken service log", () => {
  it("picks the machine by name, then make/model", () => {
    expect(matchVehicle("changed oil on the 4440", vehicles).id).toBe("t1");
    expect(matchVehicle("greased big red", vehicles).id).toBe("t2");
    expect(matchVehicle("semi two needs tires", vehicles).id).toBe("s1");
    expect(matchVehicle("the steiger blew a hose", vehicles).id).toBe("t2");
    expect(matchVehicle("something else", vehicles)).toBe(null);
  });

  it("guesses type, todo vs done, hours and cost", () => {
    expect(guessServiceType("changed the oil")).toBe("Oil Change");
    expect(guessServiceType("new front tires")).toBe("Tire Service");
    const done = localServiceParse("changed oil on the 4440 yesterday at 1,520 hours, $85", vehicles, now);
    expect(done).toMatchObject({ vehicleId: "t1", kind: "service", record: { date: "2026-06-09", type: "Oil Change", hours: "1520", cost: "85" } });
    expect(localServiceParse("semi 1 needs new brakes before harvest", vehicles, now).kind).toBe("todo");
  });

  it("uses the AI answer but only real machines", () => {
    const reply = '{"vehicle":"Semi 1 Peterbilt 379","kind":"todo","type":"Brake Service","todoText":"Replace brakes","priority":"high","dueDate":"2026-07-01","notes":"Brakes are worn.","parts":[]}';
    const r = parseServiceReply(reply, "semi 1 needs brakes, they're bad", vehicles, now);
    expect(r).toMatchObject({ vehicleId: "s2", kind: "todo", todo: { text: "Replace brakes", priority: "high", dueDate: "2026-07-01" } });
    const parts = parseServiceReply('{"vehicle":"Nope","kind":"service","type":"Filter Replacement","hours":"1,520 hrs","parts":[{"desc":"Oil filter","qty":"2","unitCost":"$40","vendor":"Brandt"}]}', "did filters on the 4440", vehicles, now);
    expect(parts.vehicleId).toBe("t1");
    expect(parts.record).toMatchObject({ type: "Filter Replacement", hours: "1520", parts: [{ desc: "Oil filter", qty: "2", unitCost: "40", vendor: "Brandt", num: "" }] });
    expect(parseServiceReply("garbage", "greased big red", vehicles, now).vehicleId).toBe("t2");
  });
});
