import { Octokit } from "octokit";
import { createAppAuth } from "@octokit/auth-app";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import type { StructuredIssue } from "../types/issue.js";

let octokitInstance: Octokit | null = null;

function getOctokit(): Octokit {
  if (!octokitInstance) {
    octokitInstance = new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: env.GITHUB_APP_ID,
        privateKey: env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, "\n"),
        installationId: env.GITHUB_APP_INSTALLATION_ID,
      },
    });
  }
  return octokitInstance;
}

export interface CreateIssueResult {
  issueNumber: number;
  issueUrl: string;
  title: string;
}

async function getExistingLabels(octokit: Octokit, owner: string, repo: string): Promise<Set<string>> {
  const labels = new Set<string>();
  try {
    const response = await octokit.rest.issues.listLabelsForRepo({
      owner,
      repo,
      per_page: 100,
    });
    for (const label of response.data) {
      labels.add(label.name);
    }
  } catch {
    logger.warn("Could not fetch repo labels, skipping label filtering");
  }
  return labels;
}

export async function createIssue(
  issue: StructuredIssue,
  owner: string,
  repo: string,
): Promise<CreateIssueResult> {
  const octokit = getOctokit();

  const existingLabels = await getExistingLabels(octokit, owner, repo);
  const validLabels = issue.labels.filter((label) => existingLabels.has(label));

  if (validLabels.length < issue.labels.length) {
    const skipped = issue.labels.filter((label) => !existingLabels.has(label));
    logger.warn("Skipped labels not found on repo", { skipped });
  }

  // Append labels as text in issue body since some orgs restrict bot label access
  const labelSuffix = validLabels.length > 0
    ? `\n\n---\n**Labels:** ${validLabels.map((l) => "`" + l + "`").join(", ")}`
    : "";
  const body = issue.body + labelSuffix;

  logger.info("Creating issue", { owner, repo, title: issue.title, labels: validLabels });
  const response = await octokit.rest.issues.create({
    owner,
    repo,
    title: issue.title,
    body,
    labels: validLabels,
  });

  return {
    issueNumber: response.data.number,
    issueUrl: response.data.html_url,
    title: response.data.title,
  };
}

/** Reset singleton for testing */
export function resetOctokit(): void {
  octokitInstance = null;
}
