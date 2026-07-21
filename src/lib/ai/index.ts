import type { AIProvider } from "./provider";
import { AnthropicProvider } from "./anthropic";
import { MockProvider } from "./mock";

/**
 * Server-side provider factory. API keys never reach the client;
 * all AI calls go through Next.js API routes that use this factory.
 */
export function getProvider(forceMock = false): AIProvider {
  const wanted = process.env.AI_PROVIDER ?? "anthropic";
  if (forceMock || wanted === "mock" || !process.env.ANTHROPIC_API_KEY) {
    return new MockProvider();
  }
  return new AnthropicProvider();
}
