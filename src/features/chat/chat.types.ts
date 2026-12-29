export type ChatRequest = {
  model: string;
  message: string;
  documentTexts?: string[];
};

export type ChatResponse = {
  model: string;
  message: { role: string; content: string };
  cached: boolean;
};