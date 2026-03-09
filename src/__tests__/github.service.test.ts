import { describe, it, expect, vi } from "vitest";

vi.mock("../config/env.js", () => ({
  env: {
    GITHUB_APP_ID: "123",
    GITHUB_APP_PRIVATE_KEY: "fake-key",
    GITHUB_APP_INSTALLATION_ID: 456,
  },
}));

const mockCreate = vi.fn().mockResolvedValue({
  data: {
    number: 42,
    html_url: "https://github.com/owner/repo/issues/42",
    title: "Fix login",
  },
});

const mockListLabels = vi.fn().mockResolvedValue({
  data: [{ name: "bug" }, { name: "enhancement" }, { name: "performance" }],
});

const mockAddLabels = vi.fn().mockResolvedValue({ data: [] });

vi.mock("octokit", () => ({
  Octokit: class {
    rest = { issues: { create: mockCreate, listLabelsForRepo: mockListLabels, addLabels: mockAddLabels } };
  },
}));

vi.mock("@octokit/auth-app", () => ({
  createAppAuth: vi.fn(),
}));

import { createIssue, resetOctokit } from "../services/github.service.js";

describe("github.service", () => {
  it("should create an issue and return result", async () => {
    resetOctokit();

    const result = await createIssue(
      { title: "Fix login", body: "Details here", labels: ["bug"] },
      "owner",
      "repo",
    );

    expect(result).toEqual({
      issueNumber: 42,
      issueUrl: "https://github.com/owner/repo/issues/42",
      title: "Fix login",
    });

    expect(mockCreate).toHaveBeenCalledWith({
      owner: "owner",
      repo: "repo",
      title: "Fix login",
      body: "Details here\n\n---\n**Labels:** `bug`",
      labels: ["bug"],
    });
  });
});
