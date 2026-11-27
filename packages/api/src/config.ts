export interface ApiConfig {
  apiKey: string;
  visionModel: string;
  baseUrl: string;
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
    pinnServiceUrl: env.PINN_SERVICE_URL?.trim().replace(/\/+$/, '') || null,
    port,
  };
}
