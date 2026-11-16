import OpenAI from "openai";

let client: OpenAI | null = null;

// Created on first use so a missing key surfaces as an error message in the UI
// instead of crashing every page that imports an AI action.
function getClient(): OpenAI {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is missing");
    }
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export const openai = {
  chat: {
    completions: {
      create: ((...args: Parameters<OpenAI["chat"]["completions"]["create"]>) =>
        getClient().chat.completions.create(
          ...args
        )) as OpenAI["chat"]["completions"]["create"],
    },
  },
};
