# Case Study: AI Gateway

**One API in front of local and cloud LLMs that aims to keep Indonesian personal data on local infrastructure.**

| | |
|---|---|
| Author | Edwin Wicaksono |
| Type | Portfolio project, backend |
| Stack | TypeScript, Express 5, PostgreSQL, Redis, Ollama, Gemini API, Vitest |
| Status | Working prototype. See [known limitations](#known-limitations) before using real data. |

![Architecture: team apps call the gateway, which routes to local Ollama or cloud Gemini](docs/architecture.svg)

## The problem

When several teams in a company start using LLMs, each one tends to integrate a provider directly. That creates three problems:

1. **Privacy.** A prompt may contain a national ID number (NIK), tax number (NPWP), or phone number. Sending it to a cloud provider can conflict with a company's obligations under Indonesia's Personal Data Protection Law (UU PDP No. 27/2022).
2. **Visibility.** Nobody can tell which team is using how many tokens.
3. **Waste.** Identical questions are paid for again each time.

Running everything locally solves privacy but gives up the cloud model. Running everything in the cloud does the opposite.

## The solution

The gateway gives teams a single endpoint and decides per request where the prompt goes:

- **Personal data detected**, or the team is marked `force_local`: use Ollama on local infrastructure.
- **Otherwise**: use Gemini.

It also authenticates each team, caches answers, and logs token usage.

## How a request flows

```mermaid
flowchart TD
    A["POST /v1/chat"] --> B{"Valid X-API-Key?"}
    B -- No --> B1["401"]
    B -- Yes --> C{"model and message present?"}
    C -- No --> C1["400"]
    C -- Yes --> D{"Answer in Redis?"}
    D -- Yes --> D1["Log usage: 0 tokens, cached"] --> Z["Return answer"]
    D -- No --> E{"Team is force_local?"}
    E -- Yes --> L["Ollama (local)"]
    E -- No --> F{"Rule matches message or documents?"}
    F -- Yes --> L
    F -- "Error while checking" --> L
    F -- No --> G["Gemini (cloud)"]
    L --> H["Log token usage"]
    G --> H
    H --> I["Cache for 10 minutes"] --> Z

    classDef local fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef cloud fill:#ffedd5,stroke:#c2410c,color:#7c2d12
    classDef error fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class L local
    class G cloud
    class B1,C1 error
```

## Key design decisions

| Decision | Why | Trade-off |
|---|---|---|
| **Regex rules for detection** | Fast, predictable, and easy to audit. No prompt has to be sent to another model to be classified. | Only finds known formats. Names, addresses, and health details are missed. |
| **Fail closed** | If rule evaluation throws an error, the request goes to the local model. | A faulty rule shifts load to local hardware. |
| **Rules grouped by market** | Each rule belongs to a market and each team has a list of markets, so another country can be added as data. | Only Indonesia (`ID`) exists today. |
| **Hashed API keys** | The database stores only the SHA-256 hash, not the key. | A lost key must be replaced; it cannot be recovered. |
| **Exact-match cache** | Simple, and repeated questions skip the model entirely. | Rephrased questions miss the cache. |
| **Feature-based folders** | `auth`, `chat`, `routing`, and `usage` each own their code. Routing is a pure function, so it can be tested without a server. | None significant at this size. |

The routing decision is small enough to read in full ([route.ts](src/features/routing/route.ts)):

```ts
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
```

## Data model

```mermaid
erDiagram
    teams ||--o{ usage_logs : generates
    teams {
        int id PK
        text name
        text api_key_hash UK
        bigint monthly_token_limit
        boolean force_local
        text[] markets
    }
    usage_logs {
        bigint id PK
        int team_id FK
        text model
        int prompt_tokens
        int completion_tokens
        boolean cached
        timestamptz created_at
    }
```

## API

| Endpoint | Purpose |
|---|---|
| `POST /v1/chat` | Send a prompt. Body: `model`, `message`, optional `documentTexts`. |
| `GET /v1/usage` | Daily token totals for the calling team. |

Both require the `X-API-Key` header. `model` selects the Ollama model; cloud requests use `GEMINI_MODEL` instead.

```bash
curl http://localhost:8080/v1/chat \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen2.5:7b","message":"What is RAG?"}'
```

The response contains `model` (the model that answered), `message`, and `cached`.

## Testing

- **Unit tests** (`npm test`) check the routing rules without any services.
- **API tests** (`npm run test:api`) exercise a running gateway: authentication, validation, both routes, caching, and usage.

As of 28 December 2026, 1 of 4 unit tests passes. Two failures expose the detection gap described below. The third is an outdated expectation: it checks for `azure`, but the target is now named `cloud`. The API tests were not run for this write-up.

## Known limitations

**Privacy and correctness, to fix first**

- **Some personal data still reaches the cloud.** Separators are stripped before the second check, which joins the number to the word before it. `NPWP 01.234.567.8-901.000` becomes `NPWP012345678901000`, so the rule's `\b` word boundary no longer matches. Separated phone numbers and NIKs following a word are affected too.
- **The cache key ignores documents.** It uses only `model` and `message`, so "summarize this" with a different document can return the previous document's answer. The cache is also shared between teams.
- **Documents are checked but not used.** `documentTexts` influences routing but is never sent to the model.
- **Ollama errors are not checked.** A failed response can be cached and returned as a success.

**Not built yet**

- `monthly_token_limit` is stored but not enforced.
- There is no fallback when a provider is down, and no streaming.

## What I would do next

1. Fix detection with digit-aware boundaries, and make the API tests assert which model answered. They currently check only for status `200`, so they cannot catch a leak.
2. Include the team and documents in the cache key, and pass documents to the model.
3. Enforce monthly limits and add timeouts for both providers.

## Run it locally

Requires Node.js, Docker, and [Ollama](https://ollama.com).

```bash
npm install
docker compose up -d
docker compose exec -T db psql -U app -d app < schema.sql   # Bash; first run only
ollama pull qwen2.5:7b
```

Create `.env`:

```ini
DATABASE_URL=postgresql://app:app@localhost:5432/app
REDIS_URL=redis://localhost:6379
OLLAMA_URL=http://localhost:11434
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-2.5-flash
```

Add a team, then start the gateway on port 8080:

```bash
docker compose exec db psql -U app -d app -c \
  "INSERT INTO teams (name, api_key_hash, monthly_token_limit)
   VALUES ('demo', encode(sha256('my-demo-key'), 'hex'), 1000000);"
npm run dev
```
