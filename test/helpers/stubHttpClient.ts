import type { HttpClient, HttpRequest, HttpResponse } from "../../src/common/types/http.types.js";

export type StubResponse =
  | { type: "response"; value: HttpResponse }
  | { type: "error"; value: Error };

export class StubHttpClient implements HttpClient {
  public readonly requests: HttpRequest[] = [];

  constructor(private readonly responses: StubResponse[]) {}

  async request(request: HttpRequest): Promise<HttpResponse> {
    this.requests.push(request);

    const next = this.responses.shift();
    if (!next) {
      throw new Error("No stubbed HTTP response left");
    }

    if (next.type === "error") {
      throw next.value;
    }

    return next.value;
  }
}