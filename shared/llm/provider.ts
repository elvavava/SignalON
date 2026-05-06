export interface LlmStatus {
  configured: boolean;
  provider: string | null;
}

export function getLlmStatus(): LlmStatus {
  const provider = process.env.OPENAI_API_KEY ? "openai" : null;

  return {
    configured: Boolean(provider),
    provider
  };
}

export async function generateOptionalLlmText(_prompt: string): Promise<string | null> {
  // TODO: Connect a real LLM provider for richer report rewriting and follow-up Q&A.
  return null;
}
