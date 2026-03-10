import { rateRequestSchema } from "../models/rate.schemas.js";
import type { RateQuote, RateRequest } from "../models/rate.types.js";
import type { CarrierRateProvider } from "../common/types/carrier.types.js";

export class RateShoppingService {
  constructor(private readonly providers: CarrierRateProvider[]) {}

  async getRates(request: RateRequest, carrier?: string): Promise<RateQuote[]> {
    const validated = rateRequestSchema.parse(request);

    const selectedProviders = carrier
      ? this.providers.filter((provider) => provider.carrierName === carrier)
      : this.providers;

    const allQuotes = await Promise.all(selectedProviders.map((provider) => provider.getRates(validated)));
    return allQuotes.flat();
  }
}