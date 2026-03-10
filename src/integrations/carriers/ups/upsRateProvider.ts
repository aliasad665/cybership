import type { CarrierRateProvider } from "../../../common/types/carrier.types.js";
import type { RateQuote, RateRequest } from "../../../models/rate.types.js";
import { UpsRateService } from "../../../services/upsRateService.js";

export class UpsRateProvider implements CarrierRateProvider {
  readonly carrierName = "UPS";

  constructor(private readonly upsRateService: UpsRateService) {}

  async getRates(request: RateRequest): Promise<RateQuote[]> {
    return this.upsRateService.fetchRates(request);
  }
}