export interface TokenState {
  accessToken: string;
  expiresAtEpochMs: number;
}

export interface UpsTokenResponse {
  token_type: string;
  issued_at?: string;
  expires_in: string;
  access_token: string;
}