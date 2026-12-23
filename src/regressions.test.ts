import { describe, expect, it } from "vitest";
import { formatRegistration } from "./format.js";

/** Real registrations: the hyphenless form must format back to the real one. */
const REAL = `4O-AOA 4X-EHA 9H-GTS 9H-WDI 9Y-TTC 9Y-TTG A6-BLT A6-BMC B-1957 B-322Y B-8385 CC-AZC CC-CPL
CS-TJQ CS-TPZ D-AGWI D-AINC EC-JDL EC-JZM EC-KDT EC-KHN EC-LRG EC-LSQ EC-MAI EC-MAN EC-MEL
EC-MIQ EC-MJC EC-MMY EC-MOO EC-MPV EC-MQL EC-MXU EC-MYC EC-NAY EC-NEI EC-NGB EC-NLX EC-NMY
EC-NUL EC-NUZ EI-EKW EI-IKL F-GKXQ F-GSPZ F-GUGN F-HYJC G-CKNY G-DBCB G-DRTK G-EZFW G-GATU
G-LCYG G-LCYW G-UZMC HA-LWA HA-LXM HB-DBU HB-JYA HS-BBF HZ-AR28 HZ-ARB LY-FAS N780AV OE-LQJ
PH-AOE PH-BXW PH-HZX PR-AQM PR-AXI PR-TYU SE-RTV SP-RZI TC-JPJ TC-LNF YU-APE ZS-YDA ZS-ZWV`.split(/\s+/);

const EXTRA = `D-AIMA D-ABYT D-EABC D-HABC D-MABC D-1234 C-FMDG C-GABC C-IABC 3DC-ABC
PU-ABC PP-ABC VH-ABC JA01AA I-ABCD OO-ABC RA-12345`.split(/\s+/);

describe("real registrations round-trip", () => {
  it.each([...REAL, ...EXTRA])("%s", (reg) => {
    const raw = reg.replace("-", "");
    expect(formatRegistration(raw)?.formatted).toBe(reg);
    expect(formatRegistration(reg)?.formatted).toBe(reg);
    expect(formatRegistration(` ${raw.toLowerCase()} `)?.formatted).toBe(reg);
  });
});

describe("nationality mark vs ITU blocks (regression)", () => {
  it("Germany uses the single-letter mark D, not the DA-DR ITU blocks", () => {
    expect(formatRegistration("DAGWI")).toMatchObject({ formatted: "D-AGWI", prefix: "D", country: "Germany" });
    expect(formatRegistration("d-ainc")).toMatchObject({ formatted: "D-AINC", country: "Germany" });
  });

  it("Canada uses C (C-F, C-G, C-I), not CF/CG", () => {
    expect(formatRegistration("CFMDG")).toMatchObject({ formatted: "C-FMDG", prefix: "C", country: "Canada" });
  });

  it("Eswatini keeps its real 3DC mark (not collapsed to 3D)", () => {
    expect(formatRegistration("3DCABC")).toMatchObject({ formatted: "3DC-ABC" });
  });

  it("Brazil's PU block is recognised", () => {
    expect(formatRegistration("PUABC")).toMatchObject({ formatted: "PU-ABC", country: "Brazil" });
  });
});

describe("countries without a general row in the source data", () => {
  it.each([
    ["LXVCA", "LX-VCA", "Luxembourg"],
    ["LX-VCA", "LX-VCA", "Luxembourg"],
    ["HL8276", "HL8276", "South Korea"],
    ["HL-8276", "HL8276", "South Korea"],
    ["7TVKS", "7T-VKS", "Algeria"],
    ["7T-VKS", "7T-VKS", "Algeria"],
  ])("%s -> %s (%s)", (raw, formatted, country) => {
    expect(formatRegistration(raw)).toMatchObject({ formatted, country });
  });

  it.each(["D-SABC", "D-TABC"])("%s stays German (no Korean ITU blocks)", (reg) => {
    expect(formatRegistration(reg.replace("-", ""))).toMatchObject({ formatted: reg, country: "Germany" });
  });
});

describe("Swiss registrations are not split on Liechtenstein's prefixes", () => {
  it.each(["HB-LLJ", "HB-LUT", "HB-0AB", "HB-3YAB", "HB-JHA", "HB-1234"])("%s", (reg) => {
    for (const raw of [reg, reg.replace("-", "")]) {
      expect(formatRegistration(raw)).toMatchObject({ formatted: reg, prefix: "HB", country: "Switzerland" });
    }
  });
});

describe("unchanged behaviour", () => {
  it.each([
    ["B-18901", "B-18901", "Taiwan"],
    ["B-KPA", "B-KPA", "Hong Kong"],
    ["B-2045", "B-2045", "China"],
    ["2-CLRK", "2-CLRK", "Guernsey"],
    ["RA-73001", "RA-73001", "Russia"],
    ["UP-B1701", "UP-B1701", "Kazakhstan"],
    ["T7-ABC", "T7-ABC", "San Marino"],
    ["9H-QAA", "9H-QAA", "Malta"],
    ["ER-AXV", "ER-AXV", "Moldova"],
    ["ZK-NZE", "ZK-NZE", "New Zealand"],
    ["EC-MXY", "EC-MXY", "Spain"],
    ["N123AB", "N123AB", "United States"],
    ["A6--RJD", "A6-RJD", "United Arab Emirates"],
    ["D-AGWI", "D-AGWI", "Germany"],
    ["C-FMDG", "C-FMDG", "Canada"],
  ])("%s -> %s (%s)", (raw, formatted, country) => {
    expect(formatRegistration(raw)).toMatchObject({ formatted, country });
  });
});

describe("invalid input", () => {
  it.each(["", "   ", "-", "QQQ999", "not-a-registration", "D-AGWIXYZ"])("%j -> null", (raw) => {
    expect(formatRegistration(raw)).toBeNull();
  });
});
