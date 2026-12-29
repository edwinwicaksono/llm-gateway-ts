import { Router } from "express";
import { requireApiKey } from "../auth/auth.middleware";
import { dailyUsage } from "./usage.service";

export const usageRoutes = Router();
usageRoutes.get("/v1/usage", requireApiKey, async (_req, res) => {
  res.json(await dailyUsage(res.locals.team.id));
});