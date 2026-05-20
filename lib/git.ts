import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function git(args: string[], cwd: string) {
  return execFileAsync("git", args, { cwd, maxBuffer: 1024 * 1024 * 10 });
}

export async function ensureGitRepo(rootDir: string) {
  try {
    await git(["rev-parse", "--is-inside-work-tree"], rootDir);
  } catch {
    await git(["init"], rootDir);
  }
  await git(["config", "user.name", "TestGenie AI"], rootDir);
  await git(["config", "user.email", "testgenie@example.com"], rootDir);
}

export async function commitProject(rootDir: string, branch: string, message: string) {
  await git(["checkout", "-B", branch], rootDir);
  await git(["add", "-A"], rootDir);
  await git(["commit", "-m", message, "--allow-empty"], rootDir);
}

export async function createGithubRepoAndPush(rootDir: string, owner: string, repo: string, token: string, branch: string) {
  const createResponse = await fetch("https://api.github.com/user/repos", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json"
    },
    body: JSON.stringify({ name: repo, private: true, auto_init: false })
  });

  if (!createResponse.ok && createResponse.status !== 422) {
    throw new Error(`GitHub repo creation failed: ${createResponse.status} ${await createResponse.text()}`);
  }

  const remote = `https://x-access-token:${token}@github.com/${owner}/${repo}.git`;
  try {
    await git(["remote", "remove", "origin"], rootDir);
  } catch {
    // ignore missing remote
  }
  await git(["remote", "add", "origin", remote], rootDir);
  await git(["push", "-u", "origin", branch], rootDir);
  return remote;
}

export async function gitSummary(rootDir: string, branch: string) {
  const status = await git(["status", "--short"], rootDir);
  return {
    branch,
    status: status.stdout.trim()
  };
}

export async function publishIfConfigured(
  rootDir: string,
  branch: string,
  owner: string,
  repo: string,
  token?: string
) {
  await ensureGitRepo(rootDir);
  await commitProject(rootDir, branch, `chore: generate ${repo}`);

  if (!token || !owner || !repo) {
    return {
      initialized: true,
      committed: true,
      pushed: false,
      branch,
      notes: ["Git repository initialized locally; configure GitHub credentials to push automatically."]
    };
  }

  const remoteUrl = await createGithubRepoAndPush(rootDir, owner, repo, token, branch);
  return {
    initialized: true,
    committed: true,
    pushed: true,
    branch,
    remoteUrl,
    notes: [`Created or reused GitHub repository ${owner}/${repo}.`]
  };
}
