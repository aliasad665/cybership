import { z } from "zod";

export const addressSchema = z.object({
  name: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional(),
  city: z.string().min(1),
  stateOrProvince: z.string().min(1),
  postalCode: z.string().min(1),
  countryCode: z.string().length(2)
});

export const packageSchema = z.object({
  length: z.number().positive(),
  width: z.number().positive(),
  height: z.number().positive(),
  dimensionUnit: z.enum(["IN", "CM"]),
  weight: z.number().positive(),
  weightUnit: z.enum(["LBS", "KGS"]),
  packagingType: z.enum(["CUSTOM", "UPS_SMALL_BOX", "UPS_MEDIUM_BOX"])
});

export const rateRequestSchema = z.object({
  shipmentId: z.string().min(1),
  origin: addressSchema,
  destination: addressSchema,
  packages: z.array(packageSchema).min(1),
  serviceLevel: z.string().optional(),
  shipDate: z.string().optional()
});

export const moneySchema = z.object({
  amount: z.number(),
  currency: z.string().min(3).max(3)
});

export const rateQuoteSchema = z.object({
  carrier: z.string().min(1),
  serviceCode: z.string().min(1),
  serviceName: z.string().min(1),
  deliveryDays: z.number().int().nonnegative().nullable(),
  totalCharge: moneySchema,
  negotiatedCharge: moneySchema.nullable(),
  raw: z.unknown().optional()
});
