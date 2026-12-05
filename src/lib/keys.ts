import "server-only";

export function liveConfigured(): boolean {
  return Boolean(process.env.TAVILY_API_KEY?.trim() && process.env.OPENAI_API_KEY?.trim());
}
