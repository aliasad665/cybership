import type { AppConfig } from "../../models/config.types.js";
import { AppError } from "../../errors.js";
import { parseJsonOrThrow } from "../../common/helpers/json.helper.js";
import type { HttpClient } from "../../common/types/http.types.js";
import type { TokenState, UpsTokenResponse } from "./upsAuth.types.js";

export class UpsTokenManager {
  private tokenState: TokenState | null = null;
  private inflight: Promise<string> | null = null;

  constructor(
    private readonly config: Pick<AppConfig, "UPS_CLIENT_ID" | "UPS_CLIENT_SECRET" | "UPS_OAUTH_URL" | "HTTP_TIMEOUT_MS">,
    private readonly httpClient: HttpClient
  ) {}

  async getAccessToken(now = Date.now()): Promise<string> {
    if (this.tokenState && now < this.tokenState.expiresAtEpochMs) {
      return this.tokenState.accessToken;
    }

    if (!this.inflight) {
      this.inflight = this.fetchToken(now).finally(() => {
        this.inflight = null;
      });
    }

    return this.inflight;
  }

  private async fetchToken(now: number): Promise<string> {
    const basicAuth = Buffer.from(`${this.config.UPS_CLIENT_ID}:${this.config.UPS_CLIENT_SECRET}`).toString("base64");
    const response = await this.httpClient.request({
      method: "POST",
      url: this.config.UPS_OAUTH_URL,
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials",
      timeoutMs: this.config.HTTP_TIMEOUT_MS
    });

    if (response.status >= 400) {
      throw new AppError("AUTH_ERROR", "Unable to acquire UPS OAuth token", {
        carrier: "UPS",
        operation: "oauth",
        statusCode: response.status,
        details: response.bodyText
      });
    }

    const parsed = parseJsonOrThrow<UpsTokenResponse>(response.bodyText, "UPS OAuth returned malformed JSON", {
      carrier: "UPS",
      operation: "oauth"
    });

    if (!parsed.access_token || !parsed.expires_in) {
      throw new AppError("MALFORMED_RESPONSE", "UPS OAuth response missing required fields", {
        carrier: "UPS",
        operation: "oauth",
        details: parsed
      });
    }

    const expiresInSeconds = Number(parsed.expires_in);
    const safeExpiresAt = now + Math.max(expiresInSeconds - 30, 1) * 1000;

    this.tokenState = {
      accessToken: parsed.access_token,
      expiresAtEpochMs: safeExpiresAt
    };

    return this.tokenState.accessToken;
  }
}