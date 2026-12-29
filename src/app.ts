import express from "express";
import { chatRoutes } from "./features/chat/chat.routes";
import { usageRoutes } from "./features/usage/usage.routes";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(chatRoutes);
  app.use(usageRoutes);
  return app;
}