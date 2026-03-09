import type { Request, Response, NextFunction } from "express";
import { feedbackRequestSchema } from "../types/feedback.js";
import { z } from "zod/v4";

export function validateFeedback(req: Request, _res: Response, next: NextFunction): void {
  const result = feedbackRequestSchema.safeParse(req.body);
  if (!result.success) {
    const error = new Error("Validation failed");
    (error as any).status = 400;
    (error as any).details = z.prettifyError(result.error);
    next(error);
    return;
  }
  req.body = result.data;
  next();
}
