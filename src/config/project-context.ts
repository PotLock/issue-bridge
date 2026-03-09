import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { logger } from "../utils/logger.js";
import type { ProjectContext } from "../types/issue.js";

const CONTEXT_FILE = resolve(process.cwd(), "PROJECT_CONTEXT.md");
const MAX_README_LENGTH = 2000;

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw };
  }

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key && value) {
      meta[key] = value;
    }
  }

  return { meta, body: match[2] };
}

function loadProjectContext(): ProjectContext {
  try {
    const raw = readFileSync(CONTEXT_FILE, "utf-8");
    const { meta, body } = parseFrontmatter(raw);

    const name = meta.name ?? "";
    const description = meta.description ?? "";
    const techStack = meta.tech_stack
      ? meta.tech_stack.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const readme = body.length > MAX_README_LENGTH
      ? body.slice(0, MAX_README_LENGTH) + "\n...(truncated)"
      : body;

    logger.info("Project context loaded", { name, techStack, readmeLength: body.length });

    return { name, description, techStack, readme };
  } catch {
    logger.warn("Could not read PROJECT_CONTEXT.md, proceeding without project context");
    return { name: "", description: "", techStack: [], readme: "" };
  }
}

export const projectContext: ProjectContext = loadProjectContext();
