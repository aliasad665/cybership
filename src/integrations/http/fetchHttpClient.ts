import { AppError } from "../../errors.js";
import type { HttpClient, HttpRequest, HttpResponse } from "../../common/types/http.types.js";

const toHeadersRecord = (headers: Headers): Record<string, string> => {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
};

export class FetchHttpClient implements HttpClient {
  async request(request: HttpRequest): Promise<HttpResponse> {
    const controller = new AbortController();
    if (typeof request.timeoutMs !== "number") {
      throw new AppError("CONFIG_ERROR", "HTTP timeoutMs is required for all outbound requests");
    }
    const timeoutMs = request.timeoutMs;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: controller.signal
      });

      const bodyText = await response.text();
      return {
        status: response.status,
        headers: toHeadersRecord(response.headers),
        bodyText
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("TIMEOUT", `HTTP timeout after ${timeoutMs}ms`, { details: request.url });
      }

      throw new AppError("HTTP_ERROR", "Network request failed", { details: error });
    } finally {
      clearTimeout(timeout);
    }
  }
}
