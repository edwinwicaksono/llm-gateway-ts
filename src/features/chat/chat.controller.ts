import type { Request, Response } from "express";
import { chat } from "./chat.service";

export async function chatController(req: Request, res: Response) {
  const { model, message, documentTexts } = req.body;
  if (!model || !message) {
    return res.status(400).json({ error: "model dan message wajib" });
  }

  const result = await chat({ model, message, documentTexts }, res.locals.team);
  res.json(result);
}