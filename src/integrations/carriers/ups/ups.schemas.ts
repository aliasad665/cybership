import { z } from "zod";

const monetaryValueSchema = z.object({
  CurrencyCode: z.string(),
  MonetaryValue: z.string()
});

const ratedShipmentSchema = z.object({
  Service: z.object({
    Code: z.string(),
    Description: z.string().optional()
  }),
  RatedShipmentWarning: z.union([z.string(), z.array(z.string())]).optional(),
  BillingWeight: z
    .object({
      UnitOfMeasurement: z.object({ Code: z.string() }).optional(),
      Weight: z.string().optional()
    })
    .optional(),
  TransportationCharges: monetaryValueSchema.optional(),
  TotalCharges: monetaryValueSchema,
  NegotiatedRateCharges: z
    .object({
      TotalCharge: monetaryValueSchema
    })
    .optional(),
  GuaranteedDelivery: z
    .object({
      BusinessDaysInTransit: z.string().optional()
    })
    .optional()
});

export const upsRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z
      .object({
        ResponseStatus: z
          .object({
            Code: z.string(),
            Description: z.string().optional()
          })
          .optional()
      })
      .optional(),
    RatedShipment: z.union([ratedShipmentSchema, z.array(ratedShipmentSchema)])
  })
});