import type { AppConfig } from "./models/config.types.js";
import { envSchema } from "./models/config.schemas.js";

export const loadConfig = (env: Record<string, string | undefined> = process.env): AppConfig => {
  return envSchema.parse(env);
};