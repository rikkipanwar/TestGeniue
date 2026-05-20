import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

export const workspaceRoot = path.join(root, "artifacts");
export const stateRoot = path.join(root, ".state");

async function ensureDir(dir: string) {
  await mkdir(dir, { recursive: true });
}

export async function ensureWorkspace() {
  await Promise.all([ensureDir(workspaceRoot), ensureDir(stateRoot)]);
}

export async function writeJson(filePath: string, data: unknown) {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

export async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function pathExists(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function createRunDir(runId: string) {
  const dir = path.join(workspaceRoot, "runs", runId);
  await ensureDir(dir);
  return dir;
}

export function safeSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "app";
}
