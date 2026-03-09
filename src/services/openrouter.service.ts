import { z } from "zod/v4";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { FEEDBACK_TO_ISSUE_SYSTEM_PROMPT, buildUserMessage } from "../prompts/feedback-to-issue.js";
import type { StructuredIssue, ProjectContext } from "../types/issue.js";

const VALID_LABELS = [
  "bug", "enhancement", "performance", "ui", "ux", "security",
  "documentation", "mobile", "accessibility", "critical",
  "api", "frontend", "backend", "infrastructure",
] as const;

const structuredIssueSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  labels: z.array(z.enum(VALID_LABELS)).min(1).max(3),
});

export async function rewriteFeedback(
  feedback: string,
  context?: ProjectContext | null,
): Promise<StructuredIssue> {
  const userMessage = buildUserMessage(feedback, context ?? null);

  logger.info("Calling OpenRouter API", { model: env.OPENROUTER_MODEL, hasContext: !!context?.name });
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENROUTER_MODEL,
      messages: [
        { role: "system", content: FEEDBACK_TO_ISSUE_SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error("OpenRouter API failed", { status: response.status, body: text });
    throw new Error(`OpenRouter API error (${response.status}): ${text}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenRouter returned empty response");
  }

  // Strip markdown fences if AI wraps JSON in ```json ... ```
  const cleaned = content.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
  const parsed = JSON.parse(cleaned);
  const result = structuredIssueSchema.safeParse(parsed);

  if (!result.success) {
    throw new Error(`Invalid AI response structure: ${z.prettifyError(result.error)}`);
  }

  return result.data;
}
