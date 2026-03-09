import { env } from "../config/env.js";
import { projectContext } from "../config/project-context.js";
import { logger } from "../utils/logger.js";
import type { FeedbackRequest, FeedbackResponse } from "../types/feedback.js";
import { rewriteFeedback } from "./openrouter.service.js";
import { createIssue } from "./github.service.js";

export async function processFeedback(input: FeedbackRequest): Promise<FeedbackResponse> {
  logger.info("Processing feedback", { length: input.feedback.length, repo: input.repo ?? "default" });

  const structuredIssue = await rewriteFeedback(input.feedback, projectContext);
  logger.info("AI rewrite complete", { title: structuredIssue.title, labels: structuredIssue.labels });

  // Parse repo or use defaults
  let owner: string;
  let repo: string;
  if (input.repo) {
    [owner, repo] = input.repo.split("/");
  } else {
    owner = env.GITHUB_DEFAULT_REPO_OWNER;
    repo = env.GITHUB_DEFAULT_REPO_NAME;
  }

  logger.info("Creating GitHub issue", { target: `${owner}/${repo}` });
  const result = await createIssue(structuredIssue, owner, repo);
  logger.info("Issue created", { issueNumber: result.issueNumber, url: result.issueUrl });

  return {
    success: true,
    data: result,
  };
}
