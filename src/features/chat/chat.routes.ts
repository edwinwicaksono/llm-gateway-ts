import { Router } from "express";
import { requireApiKey } from "../auth/auth.middleware";
import { chatController } from "./chat.controller";

export const chatRoutes = Router();
chatRoutes.post("/v1/chat", requireApiKey, chatController);