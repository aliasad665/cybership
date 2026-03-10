import type { AppConfig } from "../models/config.types.js";
import { rateQuoteSchema, rateRequestSchema } from "../models/rate.schemas.js";
import type { RateQuote, RateRequest } from "../models/rate.types.js";
import { AppError } from "../errors.js";
import { parseJsonOrThrow } from "../common/helpers/json.helper.js";
import type { HttpClient } from "../common/types/http.types.js";
import { UpsTokenManager } from "../integrations/auth/upsTokenManager.js";
import { fromUpsRateResponse, toUpsRateRequest } from "../integrations/carriers/ups/ups.mapper.js";
import { upsRateResponseSchema } from "../integrations/carriers/ups/ups.schemas.js";

export class UpsRateService {
  constructor(
    private readonly config: Pick<AppConfig, "UPS_RATING_URL" | "HTTP_TIMEOUT_MS">,
    private readonly tokenManager: UpsTokenManager,
    private readonly httpClient: HttpClient
  ) {}

  async fetchRates(request: RateRequest): Promise<RateQuote[]> {
    const validatedRequest = rateRequestSchema.parse(request);

    const token = await this.tokenManager.getAccessToken();
    const payload = toUpsRateRequest(validatedRequest);
    const response = await this.httpClient.request({
      method: "POST",
      url: this.config.UPS_RATING_URL,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        transId: validatedRequest.shipmentId,
        transactionSrc: "cybership-assessment"
      },
      body: JSON.stringify(payload),
      timeoutMs: this.config.HTTP_TIMEOUT_MS
    });

    if (response.status === 429) {
      throw new AppError("RATE_LIMITED", "UPS rate limit exceeded", {
        carrier: "UPS",
        operation: "rating",
        statusCode: response.status,
        details: response.bodyText
      });
    }

    if (response.status >= 500) {
      throw new AppError("UPSTREAM_ERROR", "UPS server error", {
        carrier: "UPS",
        operation: "rating",
        statusCode: response.status,
        details: response.bodyText
      });
    }

    if (response.status >= 400) {
      throw new AppError("HTTP_ERROR", "UPS rejected the rate request", {
        carrier: "UPS",
        operation: "rating",
        statusCode: response.status,
        details: response.bodyText
      });
    }

    const parsed = parseJsonOrThrow<unknown>(response.bodyText, "UPS rating returned malformed JSON", {
      carrier: "UPS",
      operation: "rating"
    });

    const normalized = fromUpsRateResponse(upsRateResponseSchema.parse(parsed));
    return normalized.map((quote) => rateQuoteSchema.parse(quote));
  }
}