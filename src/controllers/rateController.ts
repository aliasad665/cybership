import type { RateQuote, RateRequest } from "../models/rate.types.js";
import { RateShoppingService } from "../services/rateShoppingService.js";

export class RateController {
  constructor(private readonly rateShoppingService: RateShoppingService) {}

  async getRates(request: RateRequest, carrier?: string): Promise<RateQuote[]> {
    return this.rateShoppingService.getRates(request, carrier);
  }
}