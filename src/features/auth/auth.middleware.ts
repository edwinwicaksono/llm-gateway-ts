import { createHash } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { pool } from "../../shared/db";

export async function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const key = req.header("X-API-Key");
  if (!key) return res.status(401).json({ error: "API key wajib" });

  const hash = createHash("sha256").update(key).digest("hex");
  const { rows } = await pool.query(
    `SELECT id, force_local AS "forceLocal", markets
    FROM teams WHERE api_key_hash = $1`,
    [hash]
    );
  if (rows.length === 0) return res.status(401).json({ error: "API key tidak valid" });

  res.locals.team = rows[0];
  next();
}