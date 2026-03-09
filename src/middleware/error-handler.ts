import type { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger.js";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  logger.error(err.message, { stack: err.stack });

  // Validation errors
  if (err.status === 400) {
    res.status(400).json({
      success: false,
      error: err.message,
      details: err.details ?? undefined,
    });
    return;
  }

  // External API errors (OpenRouter, GitHub)
  if (err.message?.includes("API error") || err.message?.includes("OpenRouter") || err.message?.includes("GitHub")) {
    res.status(502).json({
      success: false,
      error: "External service error",
    });
    return;
  }

  // Generic errors
  res.status(500).json({
    success: false,
    error: "Internal server error",
  });
}
