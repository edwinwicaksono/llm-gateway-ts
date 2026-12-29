import { createHash } from "node:crypto";
import { redis } from "../../shared/redis";
import { route, type Team } from "../routing/route";
import { logUsage } from "../usage/usage.service";
import { callCloud } from "./cloud.client";
import type { ChatRequest, ChatResponse } from "./chat.types";

const OLLAMA = process.env.OLLAMA_URL ?? "http://localhost:11434";

export async function chat(req: ChatRequest, team: Team): Promise<ChatResponse> {
  const key = "chat:" + createHash("sha256").update(req.model + req.message).digest("hex");

  const cached = await redis.get(key);
  if (cached) {
    await logUsage({
      teamId: team.id,
      model: req.model,
      promptTokens: 0,
      completionTokens: 0,
      cached: true,
    });
    return { ...JSON.parse(cached), cached: true };
  }

  const target = route(req.message, req.documentTexts ?? [], team);
  let model: string;
  let message: { role: string; content: string };
  let promptTokens: number;
  let completionTokens: number;

  if (target === "cloud") {
    const r = await callCloud(req.message);
    ({ model, message, promptTokens, completionTokens } = r);
  } else {
    const r = await fetch(`${OLLAMA}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: req.model,
        messages: [{ role: "user", content: req.message }],
        stream: false,
      }),
    });
    const data = await r.json();
    model = req.model;
    message = data.message;
    promptTokens = data.prompt_eval_count ?? 0;
    completionTokens = data.eval_count ?? 0;
  }

  await logUsage({
    teamId: team.id,
    model,
    promptTokens,
    completionTokens,
    cached: false,
  });

  const result: ChatResponse = { model, message, cached: false };
  await redis.set(key, JSON.stringify(result), "EX", 600);
  return result;
}