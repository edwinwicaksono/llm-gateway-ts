import { pool } from "../../shared/db";

export async function logUsage(entry: {
  teamId: number;
  model: string;
  promptTokens: number;
  completionTokens: number;
  cached: boolean;
}) {
  await pool.query(
    `INSERT INTO usage_logs (team_id, model, prompt_tokens, completion_tokens, cached)
     VALUES ($1, $2, $3, $4, $5)`,
    [entry.teamId, entry.model, entry.promptTokens, entry.completionTokens, entry.cached]
  );
}

export async function dailyUsage(teamId: number) {
  const { rows } = await pool.query(
    `SELECT date_trunc('day', created_at) AS day,
            SUM(prompt_tokens + completion_tokens) AS tokens
     FROM usage_logs
     WHERE team_id = $1
     GROUP BY day
     ORDER BY day`,
    [teamId]
  );
  return rows;
}