import { describe, it, expect } from "vitest";
import { route, matchedRules, Team } from "./route";

const idTeam: Team = { id: 1, forceLocal: false, markets: ["ID"] };

describe("aturan Indonesia", () => {
  it("NIK → ollama", () => {
    expect(route("NIK 3201123456789012", [], idTeam)).toBe("ollama");
  });

  it("NPWP dengan titik → ollama", () => {
    expect(matchedRules("NPWP 01.234.567.8-901.000", ["ID"])).toContain("NPWP");
  });

  it("nomor HP Indonesia → ollama", () => {
    expect(route("hubungi 0812 3456 7890", [], idTeam)).toBe("ollama");
  });

  it("teks biasa → azure", () => {
    expect(route("apa itu RAG?", [], idTeam)).toBe("azure");
  });
});