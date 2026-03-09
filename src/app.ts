import express, { type Express } from "express";
import { feedbackRouter } from "./routes/feedback.route.js";
import { errorHandler } from "./middleware/error-handler.js";

export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api", feedbackRouter);

  app.use(errorHandler);

  return app;
}
