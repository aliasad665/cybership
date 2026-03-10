import { z } from "zod";

import { addressSchema, moneySchema, packageSchema, rateQuoteSchema, rateRequestSchema } from "./rate.schemas.js";

export type Address = z.infer<typeof addressSchema>;
export type Parcel = z.infer<typeof packageSchema>;
export type RateRequest = z.infer<typeof rateRequestSchema>;
export type Money = z.infer<typeof moneySchema>;
export type RateQuote = z.infer<typeof rateQuoteSchema>;