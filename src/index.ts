import "dotenv/config";

import { loadConfig } from "./config.js";
import { FetchHttpClient } from "./integrations/http/fetchHttpClient.js";
import { UpsTokenManager } from "./integrations/auth/upsTokenManager.js";
import { UpsRateProvider } from "./integrations/carriers/ups/upsRateProvider.js";
import { RateShoppingService } from "./services/rateShoppingService.js";
import { UpsRateService } from "./services/upsRateService.js";
import { RateController } from "./controllers/rateController.js";

export { RateController } from "./controllers/rateController.js";
export { RateShoppingService } from "./services/rateShoppingService.js";
export { UpsRateService } from "./services/upsRateService.js";
export { UpsRateProvider } from "./integrations/carriers/ups/upsRateProvider.js";
export { UpsTokenManager } from "./integrations/auth/upsTokenManager.js";
export * from "./models/rate.types.js";
export * from "./errors.js";

export const createDefaultRateController = (): RateController => {
  const config = loadConfig();
  const httpClient = new FetchHttpClient();
  const tokenManager = new UpsTokenManager(config, httpClient);
  const upsRateService = new UpsRateService(config, tokenManager, httpClient);
  const upsProvider = new UpsRateProvider(upsRateService);
  const rateShoppingService = new RateShoppingService([upsProvider]);

  return new RateController(rateShoppingService);
};