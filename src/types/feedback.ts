import { z } from "zod/v4";

export const feedbackRequestSchema = z.object({
  feedback: z.string().min(1, "Feedback cannot be empty").max(5000),
  repo: z.string().regex(/^[^/]+\/[^/]+$/, "Must be in format owner/repo").optional(),
});

export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;

export interface FeedbackResponse {
  success: true;
  data: {
    issueNumber: number;
    issueUrl: string;
    title: string;
  };
}
