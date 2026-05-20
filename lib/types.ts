export type AutomationFrameworkType =
  | "Data Driven Framework"
  | "Modular Driven Framework"
  | "Hybrid Framework"
  | "Behaviour Driven Framework (BDD)";

export type AutomationTool = "Selenium" | "Playwright" | "Cypress";
export type ProgrammingLanguage = "Java" | "Python" | "JavaScript / TypeScript";
export type Severity = "low" | "medium" | "high" | "critical";
export type CaseCategory =
  | "valid"
  | "invalid"
  | "edge"
  | "boundary"
  | "negative"
  | "functional"
  | "ui";

export type WorkflowConfig = {
  url: string;
  framework: AutomationFrameworkType;
  tool: AutomationTool;
  language: ProgrammingLanguage;
  branchName: string;
  repoName: string;
  owner: string;
  monitoringFrequency: "daily" | "weekly" | "hourly" | "manual";
  includeApiTests: boolean;
  crossBrowser: boolean;
  mobile: boolean;
  useGithub: boolean;
};

export type PageField = {
  name: string;
  type: string;
  required: boolean;
  options?: string[];
  placeholder?: string;
};

export type PageComponent = {
  kind: "button" | "link" | "input" | "select" | "table" | "form" | "heading" | "text";
  label: string;
  selector: string;
};

export type PageArtifact = {
  url: string;
  title: string;
  module: string;
  description: string;
  forms: Array<{
    action: string;
    method: string;
    fields: PageField[];
  }>;
  buttons: PageComponent[];
  links: PageComponent[];
  tables: PageComponent[];
  headings: string[];
  textSnippets: string[];
  apiHints: string[];
  status: number;
};

export type ApplicationAnalysis = {
  targetUrl: string;
  success: boolean;
  fetchedAt: string;
  summary: {
    modules: string[];
    pages: number;
    forms: number;
    components: number;
    apiEndpoints: number;
    workflows: number;
    validations: number;
  };
  modules: Array<{
    name: string;
    route: string;
    pages: PageArtifact[];
  }>;
  apiEndpoints: string[];
  workflows: string[];
  validations: string[];
  notes: string[];
};

export type TestCase = {
  id: string;
  title: string;
  category: CaseCategory;
  severity: Severity;
  module: string;
  pageUrl: string;
  preconditions: string[];
  steps: string[];
  assertions: string[];
  data: Record<string, string | number | boolean>;
  locatorStrategy: string[];
  selfHealingHints: string[];
};

export type GeneratedFile = {
  path: string;
  contents: string;
};

export type ScaffoldResult = {
  rootDir: string;
  files: GeneratedFile[];
  tree: string[];
  instructions: string[];
  compatibilityNotes: string[];
};

export type CaseExecution = {
  id: string;
  title: string;
  status: "passed" | "failed" | "skipped" | "healed";
  attempts: number;
  reason: string;
  artifact?: string;
};

export type ExecutionReport = {
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    healed: number;
  };
  logs: string[];
  screenshots: string[];
  cases: CaseExecution[];
};

export type ChangeSet = {
  addedModules: string[];
  removedModules: string[];
  addedPages: string[];
  removedPages: string[];
  modifiedPages: string[];
  changedValidations: string[];
  generatedCases: string[];
  deprecatedCases: string[];
};

export type MonitoringReport = {
  runAt: string;
  baselineAt?: string;
  frequency: WorkflowConfig["monitoringFrequency"];
  changeSet: ChangeSet;
  actionItems: string[];
};

export type WorkflowResult = {
  runId: string;
  config: WorkflowConfig;
  analysis: ApplicationAnalysis;
  testCases: TestCase[];
  scaffold: ScaffoldResult;
  execution: ExecutionReport;
  monitoring: MonitoringReport;
  git: {
    initialized: boolean;
    committed: boolean;
    pushed: boolean;
    branch: string;
    remoteUrl?: string;
    notes: string[];
  };
};
