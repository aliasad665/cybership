import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UpsTokenManager } from "../src/integrations/auth/upsTokenManager.js";
import { UpsRateProvider } from "../src/integrations/carriers/ups/upsRateProvider.js";
import { AppError } from "../src/errors.js";
import { RateShoppingService } from "../src/services/rateShoppingService.js";
import { UpsRateService } from "../src/services/upsRateService.js";
import { StubHttpClient } from "./helpers/stubHttpClient.js";

const oauthSuccess = readFileSync(resolve("test/fixtures/ups-oauth-success.json"), "utf8");
const ratingSuccess = readFileSync(resolve("test/fixtures/ups-rating-success.json"), "utf8");

const baseConfig = {
  UPS_CLIENT_ID: "client-id",
  UPS_CLIENT_SECRET: "client-secret",
  UPS_OAUTH_URL: "https://api.ups.com/security/v1/oauth/token",
  UPS_RATING_URL: "https://api.ups.com/api/rating/v1/Rate",
  HTTP_TIMEOUT_MS: 5000
};

const sampleRequest = {
  shipmentId: "shipment-123",
  origin: {
    name: "Origin",
    addressLine1: "123 Main",
    city: "Austin",
    stateOrProvince: "TX",
    postalCode: "78701",
    countryCode: "US"
  },
  destination: {
    name: "Destination",
    addressLine1: "456 Market",
    city: "Seattle",
    stateOrProvince: "WA",
    postalCode: "98101",
    countryCode: "US"
  },
  packages: [
    {
      length: 10,
      width: 8,
      height: 4,
      dimensionUnit: "IN" as const,
      weight: 2,
      weightUnit: "LBS" as const,
      packagingType: "CUSTOM" as const
    }
  ]
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UPS integration service", () => {
  it("builds UPS payload and normalizes successful response", async () => {
    const stubHttpClient = new StubHttpClient([
      {
        type: "response",
        value: { status: 200, headers: {}, bodyText: oauthSuccess }
      },
      {
        type: "response",
        value: { status: 200, headers: {}, bodyText: ratingSuccess }
      }
    ]);

    const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
    const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
    const provider = new UpsRateProvider(upsRateService);
    const service = new RateShoppingService([provider]);

    const quotes = await service.getRates(sampleRequest);

    expect(quotes).toHaveLength(2);
    expect(quotes[0]).toMatchObject({
      carrier: "UPS",
      serviceCode: "03",
      totalCharge: { amount: 12.34, currency: "USD" },
      negotiatedCharge: { amount: 10.11, currency: "USD" },
      deliveryDays: 3
    });

    const ratingRequest = stubHttpClient.requests[1];
    const body = JSON.parse(ratingRequest.body ?? "{}");
    expect(body.RateRequest.Shipment.Shipper.Address.PostalCode).toBe("78701");
    expect(body.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe("2");
    expect(ratingRequest.headers?.Authorization).toBe("Bearer token-abc-123");
  });

  it("reuses token before expiry and refreshes after expiry", async () => {
    const stubHttpClient = new StubHttpClient([
      { type: "response", value: { status: 200, headers: {}, bodyText: oauthSuccess } },
      { type: "response", value: { status: 200, headers: {}, bodyText: ratingSuccess } },
      { type: "response", value: { status: 200, headers: {}, bodyText: ratingSuccess } },
      {
        type: "response",
        value: {
          status: 200,
          headers: {},
          bodyText: JSON.stringify({
            token_type: "Bearer",
            expires_in: "3600",
            access_token: "token-refreshed"
          })
        }
      },
      { type: "response", value: { status: 200, headers: {}, bodyText: ratingSuccess } }
    ]);

    const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
    const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
    const provider = new UpsRateProvider(upsRateService);

    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(0);
    await provider.getRates(sampleRequest);

    nowSpy.mockReturnValue(1000);
    await provider.getRates(sampleRequest);

    nowSpy.mockReturnValue(3_700_000);
    await provider.getRates(sampleRequest);

    expect(stubHttpClient.requests.filter((r) => r.url === baseConfig.UPS_OAUTH_URL)).toHaveLength(2);
    const thirdRating = stubHttpClient.requests[4];
    expect(thirdRating.headers?.Authorization).toBe("Bearer token-refreshed");
  });

  it("maps 4xx/5xx/rate-limit to structured errors", async () => {
    const scenarios = [
      { status: 400, expectedCode: "HTTP_ERROR" },
      { status: 429, expectedCode: "RATE_LIMITED" },
      { status: 503, expectedCode: "UPSTREAM_ERROR" }
    ] as const;

    for (const scenario of scenarios) {
      const stubHttpClient = new StubHttpClient([
        { type: "response", value: { status: 200, headers: {}, bodyText: oauthSuccess } },
        {
          type: "response",
          value: { status: scenario.status, headers: {}, bodyText: "{\"error\":\"bad\"}" }
        }
      ]);
      const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
      const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
      const provider = new UpsRateProvider(upsRateService);

      await expect(provider.getRates(sampleRequest)).rejects.toMatchObject({
        code: scenario.expectedCode
      });
    }
  });

  it("returns malformed-response errors for broken UPS payloads", async () => {
    const stubHttpClient = new StubHttpClient([
      { type: "response", value: { status: 200, headers: {}, bodyText: oauthSuccess } },
      { type: "response", value: { status: 200, headers: {}, bodyText: "not-json" } }
    ]);

    const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
    const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
    const provider = new UpsRateProvider(upsRateService);

    await expect(provider.getRates(sampleRequest)).rejects.toMatchObject({
      code: "MALFORMED_RESPONSE"
    });
  });

  it("surfaces timeout errors from HTTP layer", async () => {
    const timeoutError = new AppError("TIMEOUT", "timeout");
    const stubHttpClient = new StubHttpClient([{ type: "error", value: timeoutError }]);

    const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
    const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
    const provider = new UpsRateProvider(upsRateService);

    await expect(provider.getRates(sampleRequest)).rejects.toMatchObject({
      code: "TIMEOUT"
    });
  });

  it("fails fast on invalid inputs before outbound calls", async () => {
    const stubHttpClient = new StubHttpClient([]);
    const tokenManager = new UpsTokenManager(baseConfig, stubHttpClient);
    const upsRateService = new UpsRateService(baseConfig, tokenManager, stubHttpClient);
    const provider = new UpsRateProvider(upsRateService);

    await expect(
      provider.getRates({
        ...sampleRequest,
        packages: []
      })
    ).rejects.toThrow();

    expect(stubHttpClient.requests).toHaveLength(0);
  });
});