export interface ApiConfig {
  apiKey: string;
  visionModel: string;
  baseUrl: string;
  geminiApiKey: string;
  groqApiKey: string;
  openrouterApiKey: string;
  geminiModel: string;
  groqModel: string;
  openrouterModel: string;
  allowOpenAiFallback: boolean;
  pinnServiceUrl: string | null;
  port: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const port = Number(env.API_PORT || 8787);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid port.');
  return {
    apiKey: env.OPENAI_API_KEY?.trim() || '',
    visionModel: env.VISION_MODEL?.trim() || 'gpt-5.2',
    baseUrl: (env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    geminiApiKey: env.GEMINI_API_KEY?.trim() || '',
    groqApiKey: env.GROQ_API_KEY?.trim() || '',
    openrouterApiKey: env.OPENROUTER_API_KEY?.trim() || '',
    geminiModel: env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    groqModel: env.GROQ_MODEL?.trim() || 'qwen/qwen3.8-27b',
    openrouterModel: env.OPENROUTER_MODEL?.trim() || 'nvidia/nemotron-3.5-super-vl:free',
    allowOpenAiFallback: env.VISION_ALLOW_OPENAI_FALLBACK === '1',
    pinnServiceUrl: env.PINN_SERVICE_URL?.trim().replace(/\/+$/, '') || null,
    port,
  };
}
