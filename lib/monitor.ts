import { readJson, writeJson } from "@/lib/storage";
import type { ApplicationAnalysis, ChangeSet, MonitoringReport, WorkflowConfig } from "@/lib/types";
import path from "node:path";

type Snapshot = {
  capturedAt: string;
  targetUrl: string;
  modules: string[];
  pages: string[];
  validations: string[];
  analysis: ApplicationAnalysis;
};

function compareSnapshots(previous: Snapshot | null, next: Snapshot): ChangeSet {
  if (!previous) {
    return {
      addedModules: next.modules,
      removedModules: [],
      addedPages: next.pages,
      removedPages: [],
      modifiedPages: [],
      changedValidations: next.validations,
      generatedCases: [],
      deprecatedCases: []
    };
  }

  const prevPages = new Set(previous.pages);
  const nextPages = new Set(next.pages);
  const prevModules = new Set(previous.modules);
  const nextModules = new Set(next.modules);
  const prevValidations = new Set(previous.validations);
  const nextValidations = new Set(next.validations);

  return {
    addedModules: next.modules.filter((item) => !prevModules.has(item)),
    removedModules: previous.modules.filter((item) => !nextModules.has(item)),
    addedPages: next.pages.filter((item) => !prevPages.has(item)),
    removedPages: previous.pages.filter((item) => !nextPages.has(item)),
    modifiedPages: next.pages.filter((item) => prevPages.has(item)),
    changedValidations: [
      ...next.validations.filter((item) => !prevValidations.has(item)),
      ...previous.validations.filter((item) => !nextValidations.has(item))
    ],
    generatedCases: next.pages.filter((item) => !prevPages.has(item)),
    deprecatedCases: previous.pages.filter((item) => !nextPages.has(item))
  };
}

export async function runMonitoringCycle(
  stateRoot: string,
  config: WorkflowConfig,
  analysis: ApplicationAnalysis
): Promise<MonitoringReport> {
  const file = path.join(stateRoot, "monitor.json");
  const previous = await readJson<Snapshot | null>(file, null);
  const current: Snapshot = {
    capturedAt: new Date().toISOString(),
    targetUrl: config.url,
    modules: analysis.modules.map((module) => module.name),
    pages: analysis.modules.flatMap((module) => module.pages.map((page) => page.url)),
    validations: analysis.validations,
    analysis
  };

  const changeSet = compareSnapshots(previous, current);
  const actionItems: string[] = [];
  if (changeSet.addedModules.length) actionItems.push(`Generate test coverage for modules: ${changeSet.addedModules.join(", ")}`);
  if (changeSet.addedPages.length) actionItems.push(`Create or update page objects for pages: ${changeSet.addedPages.join(", ")}`);
  if (changeSet.removedPages.length) actionItems.push(`Retire obsolete test scripts for pages: ${changeSet.removedPages.join(", ")}`);
  if (changeSet.changedValidations.length) actionItems.push(`Refine validation assertions for changed rules.`);
  if (!actionItems.length) actionItems.push("No structural drift detected; keep the suite on watch.");

  await writeJson(file, current);
  return {
    runAt: current.capturedAt,
    baselineAt: previous?.capturedAt,
    frequency: config.monitoringFrequency,
    changeSet,
    actionItems
  };
}
