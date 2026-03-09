import { Router, type Request, type Response, type NextFunction } from "express";
import { validateFeedback } from "../middleware/validate-feedback.js";
import { processFeedback } from "../services/feedback.service.js";

export const feedbackRouter: Router = Router();

feedbackRouter.post(
  "/feedback",
  validateFeedback,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await processFeedback(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);
