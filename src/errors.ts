import type { ErrorCode, ErrorMeta } from "./common/types/error.types.js";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly meta?: ErrorMeta;

  constructor(code: ErrorCode, message: string, meta?: ErrorMeta) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.meta = meta;
  }
}

export const asAppError = (error: unknown, fallbackMessage = "Unexpected error"): AppError => {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    return new AppError("UNKNOWN_ERROR", error.message);
  }

  return new AppError("UNKNOWN_ERROR", fallbackMessage, { details: error });
};