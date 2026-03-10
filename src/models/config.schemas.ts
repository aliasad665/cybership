import { z } from "zod";

export const envSchema = z.object({
  UPS_CLIENT_ID: z.string().min(1),
  UPS_CLIENT_SECRET: z.string().min(1),
  UPS_OAUTH_URL: z.string().url(),
  UPS_RATING_URL: z.string().url(),
  HTTP_TIMEOUT_MS: z.coerce.number().int().positive()
});
