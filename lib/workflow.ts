import crypto from "node:crypto";
import path from "node:path";
import { analyzeApplication } from "@/lib/analyzer";
import { executeGeneratedSuite } from "@/lib/executor";
import { publishIfConfigured } from "@/lib/git";
import { runMonitoringCycle } from "@/lib/monitor";
import { scaffoldProject } from "@/lib/scaffold";
import { generateTestCases } from "@/lib/test-generation";
import { createRunDir, ensureWorkspace, readJson, stateRoot, writeJson } from "@/lib/storage";
import type { WorkflowConfig, WorkflowResult } from "@/lib/types";

export async function runWorkflow(config: WorkflowConfig, githubToken?: string) {
  await ensureWorkspace();
  const runId = `run-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const runDir = await createRunDir(runId);

  const analysis = await analyzeApplication(config.url);
  const testCases = generateTestCases(analysis).filter(
    (testCase) => config.includeApiTests || testCase.module !== "API Layer"
  );
  const scaffold = await scaffoldProject(runDir, analysis, testCases, config.framework, config.tool, config.language);
  const execution = await executeGeneratedSuite(runDir, analysis, testCases);
  const monitoring = await runMonitoringCycle(stateRoot, config, analysis);

  const git = config.useGithub
    ? await publishIfConfigured(
        scaffold.rootDir,
        config.branchName,
        config.owner,
        config.repoName,
        githubToken || process.env.GITHUB_TOKEN
      )
    : {
        initialized: false,
        committed: false,
        pushed: false,
        branch: config.branchName,
        notes: ["GitHub integration was disabled for this run."]
      };

  const result: WorkflowResult = {
    runId,
    config,
    analysis,
    testCases,
    scaffold,
    execution,
    monitoring,
    git
  };

  await writeJson(path.join(runDir, "workflow-result.json"), result);
  await writeJson(path.join(stateRoot, "latest.json"), result);
  return result;
}

export async function getLatestWorkflowResult() {
  return readJson<WorkflowResult | null>(path.join(stateRoot, "latest.json"), null);
}
