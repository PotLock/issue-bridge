import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../config/env.js", () => ({
  env: {
    PORT: 3000,
    OPENROUTER_API_KEY: "test-key",
    OPENROUTER_MODEL: "test-model",
    GITHUB_APP_ID: "123",
    GITHUB_APP_PRIVATE_KEY: "fake-key",
    GITHUB_APP_INSTALLATION_ID: 456,
    GITHUB_DEFAULT_REPO_OWNER: "default-owner",
    GITHUB_DEFAULT_REPO_NAME: "default-repo",
  },
}));

vi.mock("../config/project-context.js", () => ({
  projectContext: {
    name: "TestProject",
    description: "A test project",
    techStack: ["typescript", "express"],
    readme: "# Test",
  },
}));

vi.mock("../services/openrouter.service.js", () => ({
  rewriteFeedback: vi.fn().mockResolvedValue({
    title: "Fix login page performance",
    body: "## Description\nLogin page is slow",
    labels: ["bug", "performance"],
  }),
}));

vi.mock("../services/github.service.js", () => ({
  createIssue: vi.fn().mockResolvedValue({
    issueNumber: 42,
    issueUrl: "https://github.com/owner/repo/issues/42",
    title: "Fix login page performance",
  }),
}));

import { createApp } from "../app.js";
import { createIssue } from "../services/github.service.js";
import { rewriteFeedback } from "../services/openrouter.service.js";

describe("POST /api/feedback", () => {
  const app = createApp();

  it("should return 201 with issue data", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .send({ feedback: "Login is slow on mobile Safari" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.issueNumber).toBe(42);
    expect(res.body.data.issueUrl).toContain("github.com");
  });

  it("should use default repo when none provided", async () => {
    await request(app)
      .post("/api/feedback")
      .send({ feedback: "Something broken" });

    expect(createIssue).toHaveBeenCalledWith(
      expect.any(Object),
      "default-owner",
      "default-repo",
    );
  });

  it("should pass AI labels directly to createIssue", async () => {
    await request(app)
      .post("/api/feedback")
      .send({ feedback: "Bug report" });

    expect(createIssue).toHaveBeenCalledWith(
      expect.objectContaining({
        labels: ["bug", "performance"],
      }),
      expect.any(String),
      expect.any(String),
    );
  });

  it("should return 400 for empty feedback", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .send({ feedback: "" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should return 400 for missing feedback", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .send({});

    expect(res.status).toBe(400);
  });

  it("should return 400 for invalid repo format", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .send({ feedback: "test", repo: "invalid-format" });

    expect(res.status).toBe(400);
  });

  it("should pass project context to rewriteFeedback", async () => {
    await request(app)
      .post("/api/feedback")
      .send({ feedback: "Sandbox leaks env vars" });

    expect(rewriteFeedback).toHaveBeenCalledWith(
      "Sandbox leaks env vars",
      expect.objectContaining({
        name: "TestProject",
        techStack: ["typescript", "express"],
      }),
    );
  });
});

describe("GET /health", () => {
  const app = createApp();

  it("should return ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
