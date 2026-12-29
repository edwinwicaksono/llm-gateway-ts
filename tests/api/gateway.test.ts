import { config } from "dotenv";
config({ path: ".env.test", override: true, debug: true });
import { describe, it, expect } from "vitest";

const BASE = process.env.BASE_URL ?? "http://localhost:8080";
const KEY = process.env.TEST_API_KEY ?? "kunci-uji-123";
console.log(BASE)
console.log(KEY)

async function post(body: unknown, key?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (key) headers["X-API-Key"] = key;
  
  return fetch(`${BASE}/v1/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("gateway API", () => {
  it("tanpa API key → 401", async () => {
    const res = await post({ model: "qwen2.5:7b", message: "halo" });
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("API key wajib");
  });

  it("API key salah → 401", async () => {
    const res = await post({ model: "qwen2.5:7b", message: "halo" }, "salah");
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("API key tidak valid");
  });

  it("body tanpa message → 400", async () => {
    const res = await post({ model: "qwen2.5:7b" }, KEY);
    expect(res.status).toBe(400);
  });

  it("pesan biasa → cloud (Gemini)", async () => {
    const res = await post({ model: "qwen2.5:7b", message: "apa itu RAG?" }, KEY);
    expect(res.status).toBe(200);
  });

  it("NIK di pesan → 200 dari Ollama", async () => {
    const res = await post({ model: "qwen2.5:7b", message: "NIK saya 3201123456789012" }, KEY);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toBeDefined();
  });

  it("NIK dengan pemisah → 200", async () => {
    const res = await post({ model: "qwen2.5:7b", message: "NIK 3201-1234-5678-9012" }, KEY);
    expect(res.status).toBe(200);
  });

  it("NIK hanya di dokumen → 200", async () => {
    const res = await post(
      {
        model: "qwen2.5:7b",
        message: "tolong ringkas",
        documentTexts: ["Nama: Budi, NIK 3201123456789012"],
      },
      KEY
    );
    expect(res.status).toBe(200);
  });

  it("pesan yang sama kedua kali → cached: true", async () => {
    const payload = { model: "qwen2.5:7b", message: "NIK cache 3201123456789012" };
    await post(payload, KEY);
    const res = await post(payload, KEY);
    expect((await res.json()).cached).toBe(true);
  });

  it("GET /v1/usage → array", async () => {
    const res = await fetch(`${BASE}/v1/usage`, { headers: { "X-API-Key": KEY } });
    expect(res.status).toBe(200);
    expect(Array.isArray(await res.json())).toBe(true);
  });
});