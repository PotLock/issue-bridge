import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock env before importing service
vi.mock("../config/env.js", () => ({
  env: {
    OPENROUTER_API_KEY: "test-key",
    OPENROUTER_MODEL: "test-model",
  },
}));

import { rewriteFeedback } from "../services/openrouter.service.js";

describe("openrouter.service", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("should return structured issue from AI response", async () => {
    const mockResponse = {
      title: "Fix login page performance",
      body: "## Description\nLogin page is slow on mobile",
      labels: ["bug", "performance"],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: JSON.stringify(mockResponse) } }],
        }),
    });

    const result = await rewriteFeedback("Login is slow");

    expect(result).toEqual(mockResponse);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://openrouter.ai/api/v1/chat/completions",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("should throw on non-ok response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: () => Promise.resolve("Rate limited"),
    });

    await expect(rewriteFeedback("test")).rejects.toThrow("OpenRouter API error (429)");
  });

  it("should throw on empty AI response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ choices: [{ message: { content: "" } }] }),
    });

    await expect(rewriteFeedback("test")).rejects.toThrow("empty response");
  });

  it("should throw on invalid JSON structure", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: JSON.stringify({ title: "ok" }) } }],
        }),
    });

    await expect(rewriteFeedback("test")).rejects.toThrow("Invalid AI response");
  });

  it("should include project context in user message when provided", async () => {
    const mockResponse = {
      title: "Fix sandbox isolation issue",
      body: "## Description\nSandbox process leaks env vars",
      labels: ["bug", "security"],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: JSON.stringify(mockResponse) } }],
        }),
    });

    const context = {
      name: "ZeroBuild",
      description: "Autonomous Software Factory",
      techStack: ["rust", "multi-agent"],
      readme: "# ZeroBuild\nBuilds software autonomously",
    };

    const result = await rewriteFeedback("Sandbox leaks env vars", context);

    expect(result).toEqual(mockResponse);

    const fetchCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(fetchCall[1].body);
    const userMsg = body.messages[1].content;

    expect(userMsg).toContain("[Project Context]");
    expect(userMsg).toContain("ZeroBuild");
    expect(userMsg).toContain("rust, multi-agent");
    expect(userMsg).toContain("[Problem/Request]");
    expect(userMsg).toContain("Sandbox leaks env vars");
  });

  it("should send plain feedback when no context provided", async () => {
    const mockResponse = {
      title: "Fix bug",
      body: "## Description\nSomething broken",
      labels: ["bug"],
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: JSON.stringify(mockResponse) } }],
        }),
    });

    await rewriteFeedback("Something broken");

    const fetchCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(fetchCall[1].body);
    const userMsg = body.messages[1].content;

    expect(userMsg).toBe("Something broken");
    expect(userMsg).not.toContain("[Project Context]");
  });
});
