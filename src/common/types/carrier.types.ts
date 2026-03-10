import type { RateQuote, RateRequest } from "../../models/rate.types.js";

export interface CarrierRateProvider {
  readonly carrierName: string;
  getRates(request: RateRequest): Promise<RateQuote[]>;
}