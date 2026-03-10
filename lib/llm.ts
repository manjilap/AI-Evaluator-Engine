import { GoogleGenerativeAI } from "@google/generative-ai";

export interface LLMResponse {
  text: string;
  tokenCount?: number;
  latencyMs: number;
}

let genAI: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your-gemini-api-key-here") {
      throw new Error(
        "GEMINI_API_KEY is not configured. Set it in .env.local"
      );
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

export async function callLLM(
  prompt: string,
  systemPrompt?: string
): Promise<LLMResponse> {
  const client = getClient();
  const model = client.getGenerativeModel({
    model: "gemini-2.5-pro",
    ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
  });

  const start = Date.now();
  const result = await model.generateContent(prompt);
  const latencyMs = Date.now() - start;
  const response = result.response;

  return {
    text: response.text(),
    tokenCount: response.usageMetadata?.totalTokenCount,
    latencyMs,
  };
}
