import { RULES, type Market } from "./rules";

export type Target = "ollama" | "cloud";
export type Team = { id: number; forceLocal: boolean; markets: Market[] };

const normalize = (t: string) => t.replace(/[\s.\-]/g, "");

export function matchedRules(text: string, markets: Market[]): string[] {
  const active = RULES.filter((r) => markets.includes(r.market));
  return active
    .filter((r) => r.pattern.test(text) || r.pattern.test(normalize(text)))
    .map((r) => r.name);
}

export function route(message: string, documentTexts: string[], team: Team): Target {
  try {
    if (team.forceLocal) return "ollama";
    const texts = [message, ...documentTexts];
    const hit = texts.some((t) => matchedRules(t, team.markets).length > 0);
    return hit ? "ollama" : "cloud";
  } catch {
    return "ollama"; // fail-closed
  }
}