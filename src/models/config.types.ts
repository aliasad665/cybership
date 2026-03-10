import { z } from "zod";

import { envSchema } from "./config.schemas.js";

export type AppConfig = z.infer<typeof envSchema>;