# Carrier Integration Service (UPS Rating)

This is a TypeScript backend module for getting UPS shipping rates through a clean internal interface.  
The main flow is:

1. validate internal rate request input
2. map it to UPS request shape
3. fetch/refresh OAuth token
4. call UPS Rating API
5. validate + normalize UPS response into internal quote objects

## Design decisions

### 1) Keep domain models separate from carrier payloads

- Internal request/response types live in `src/models/rate.types.ts`
- Runtime validation for those models is in `src/models/rate.schemas.ts`
- UPS payload specifics are isolated under `src/integrations/carriers/ups/`

Reason: UPS field names and structures are noisy and can change. Keeping them isolated means app-level code does not depend on UPS wire format.

### 2) Provider abstraction for future carriers

- `src/common/types/carrier.types.ts` defines the provider contract
- `src/services/rateShoppingService.ts` works with providers, not UPS directly
- `src/integrations/carriers/ups/upsRateProvider.ts` is the UPS implementation

Reason: makes adding another carrier (FedEx/USPS/etc.) a plug-in step instead of a service rewrite.

### 3) OAuth lifecycle handled in one place

- `src/integrations/auth/upsTokenManager.ts` owns token fetch, cache, and refresh behavior

Reason: token logic is cross-cutting and error-prone. Centralizing it avoids duplication and keeps service logic focused on rating.

### 4) Structured errors instead of raw exceptions

- `src/errors.ts` defines app-level error shape/codes
- HTTP and UPS response failures are mapped into explicit codes in service/integration layers

Reason: callers can handle known failure classes (`RATE_LIMITED`, `UPSTREAM_ERROR`, `TIMEOUT`, etc.) reliably.

### 5) Integration-style tests with stubbed transport

- `test/upsRate.integration.test.ts` exercises service + provider + token manager together
- `test/helpers/stubHttpClient.ts` simulates UPS/OAuth responses without real network calls

Reason: this gives high-confidence behavior checks while staying deterministic and fast.

## Project structure

- `src/controllers/`: boundary layer (`RateController`)
- `src/services/`: orchestration and business logic (`RateShoppingService`, `UpsRateService`)
- `src/integrations/http/`: transport adapter (`FetchHttpClient`)
- `src/integrations/auth/`: UPS OAuth integration
- `src/integrations/carriers/ups/`: UPS mapping/schemas/provider
- `src/models/`: domain and config types/schemas
- `test/`: fixtures and integration tests

## How to run

### Prerequisites

- Node.js 20+
- pnpm

### Setup

```bash
pnpm install
```

Create `.env` from `.env.example` and set:

- `UPS_CLIENT_ID`
- `UPS_CLIENT_SECRET`
- `UPS_OAUTH_URL`
- `UPS_RATING_URL`
- `HTTP_TIMEOUT_MS`

PowerShell example:

```powershell
Copy-Item .env.example .env
```

### Run tests

```bash
pnpm test
```

### Run demo entrypoint

```bash
pnpm start
```

`src/demo.ts` builds a sample shipment request through `createDefaultRateController()` and prints normalized quotes.

## What I would improve with more time

1. Add retry with backoff/jitter for transient UPS and auth failures.
2. Expand UPS response schema coverage for more edge-case payload variants.
3. Add richer observability (request IDs, latency metrics, structured logs).
4. Add a CI pipeline for typecheck/build/test on every push.
5. Add a lightweight API layer (HTTP endpoint) around `RateController` for real service deployment.
