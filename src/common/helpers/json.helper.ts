import { AppError } from "../../errors.js";

export const parseJsonOrThrow = <T>(jsonText: string, message: string, meta?: Record<string, unknown>): T => {
  try {
    return JSON.parse(jsonText) as T;
  } catch {
    throw new AppError("MALFORMED_RESPONSE", message, { details: jsonText, ...meta });
  }
};