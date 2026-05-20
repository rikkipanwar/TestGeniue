"use client";

import { useEffect, useState } from "react";
import type { WorkflowResult } from "@/lib/types";

const frameworkOptions = [
  "Data Driven Framework",
  "Modular Driven Framework",
  "Hybrid Framework",
  "Behaviour Driven Framework (BDD)"
] as const;

const toolOptions = ["Selenium", "Playwright", "Cypress"] as const;
const languageOptions = ["Java", "Python", "JavaScript / TypeScript"] as const;

type FormState = {
  url: string;
  framework: (typeof frameworkOptions)[number];
  tool: (typeof toolOptions)[number];
  language: (typeof languageOptions)[number];
  branchName: string;
  repoName: string;
  owner: string;
  monitoringFrequency: "daily" | "weekly" | "hourly" | "manual";
  includeApiTests: boolean;
  crossBrowser: boolean;
  mobile: boolean;
  useGithub: boolean;
  githubToken: string;
};

const initialState: FormState = {
  url: "https://example.com",
  framework: "Hybrid Framework",
  tool: "Playwright",
  language: "JavaScript / TypeScript",
  branchName: "ai-generated-suite",
  repoName: "ai-testing-automation",
  owner: "",
  monitoringFrequency: "daily",
  includeApiTests: true,
  crossBrowser: true,
  mobile: true,
  useGithub: false,
  githubToken: ""
};

function toTagColor(value: string) {
  if (value === "passed" || value === "healed") return "good";
  if (value === "failed") return "bad";
  return "warn";
}

export default function Page() {
  const [form, setForm] = useState<FormState>(initialState);
  const [result, setResult] = useState<WorkflowResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [loadingLatest, setLoadingLatest] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setLoadingLatest(true);
        const response = await fetch("/api/latest");
        const data = await response.json();
        if (data && data.runId) setResult(data as WorkflowResult);
      } catch {
        // ignore initial load failures
      } finally {
        setLoadingLatest(false);
      }
    })();
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function runWorkflow() {
    setError(null);
    setIsRunning(true);
    try {
      const response = await fetch("/api/workflow", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || "Workflow execution failed");
      }
      setResult(data as WorkflowResult);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsRunning(false);
    }
  }

  const latest = result;
  const summary = latest?.execution.summary;
  const analysis = latest?.analysis;

  return (
    <main className="shell">
      <div className="container">
        <section className="hero">
          <div className="eyebrow">AI-powered software testing automation platform</div>
          <h1>Generate, execute, heal, and maintain enterprise test automation.</h1>
          <p>
            Feed the app a URL and it will crawl the target application, infer modules and workflows,
            generate valid, invalid, edge, boundary, negative, functional, and UI test cases, scaffold a
            framework, simulate execution, produce monitoring deltas, and prepare GitHub-ready project output.
          </p>
        </section>

        <div className="grid">
          <section className="stack">
            <div className="panel">
              <div className="head">
                <div>
                  <h2>Workflow Input</h2>
                  <div className="muted">Enter the target application and automation profile.</div>
                </div>
                <div className="tag">{loadingLatest ? "Loading latest run..." : latest ? `Run ${latest.runId}` : "No run yet"}</div>
              </div>
              <div className="body">
                <div className="form">
                  <div className="field">
                    <label htmlFor="url">Application URL</label>
                    <input
                      id="url"
                      value={form.url}
                      onChange={(event) => update("url", event.target.value)}
                      placeholder="https://your-app.example"
                    />
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="framework">Framework Type</label>
                      <select
                        id="framework"
                        value={form.framework}
                        onChange={(event) => update("framework", event.target.value as FormState["framework"])}
                      >
                        {frameworkOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="tool">Automation Tool</label>
                      <select
                        id="tool"
                        value={form.tool}
                        onChange={(event) => update("tool", event.target.value as FormState["tool"])}
                      >
                        {toolOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="language">Programming Language</label>
                      <select
                        id="language"
                        value={form.language}
                        onChange={(event) => update("language", event.target.value as FormState["language"])}
                      >
                        {languageOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="branch">Branch Name</label>
                      <input
                        id="branch"
                        value={form.branchName}
                        onChange={(event) => update("branchName", event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="repo">Repository Name</label>
                      <input
                        id="repo"
                        value={form.repoName}
                        onChange={(event) => update("repoName", event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="owner">GitHub Owner</label>
                      <input
                        id="owner"
                        value={form.owner}
                        onChange={(event) => update("owner", event.target.value)}
                        placeholder="org-or-username"
                      />
                    </div>
                  </div>

                  <div className="row">
                    <div className="field">
                      <label htmlFor="monitoring">Monitoring Frequency</label>
                      <select
                        id="monitoring"
                        value={form.monitoringFrequency}
                        onChange={(event) =>
                          update("monitoringFrequency", event.target.value as FormState["monitoringFrequency"])
                        }
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="hourly">Hourly</option>
                        <option value="manual">Manual</option>
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="githubToken">GitHub Token</label>
                      <input
                        id="githubToken"
                        value={form.githubToken}
                        onChange={(event) => update("githubToken", event.target.value)}
                        placeholder="Optional, used for automatic repo creation and push"
                      />
                    </div>

                    <div className="field">
                      <label>&nbsp;</label>
                      <div className="chips">
                        <label className="chip">
                          <input
                            type="checkbox"
                            checked={form.useGithub}
                            onChange={(event) => update("useGithub", event.target.checked)}
                          />{" "}
                          GitHub integration
                        </label>
                        <label className="chip">
                          <input
                            type="checkbox"
                            checked={form.includeApiTests}
                            onChange={(event) => update("includeApiTests", event.target.checked)}
                          />{" "}
                          API tests
                        </label>
                        <label className="chip">
                          <input
                            type="checkbox"
                            checked={form.crossBrowser}
                            onChange={(event) => update("crossBrowser", event.target.checked)}
                          />{" "}
                          Cross-browser
                        </label>
                        <label className="chip">
                          <input
                            type="checkbox"
                            checked={form.mobile}
                            onChange={(event) => update("mobile", event.target.checked)}
                          />{" "}
                          Mobile
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="actions">
                    <button className="button" type="button" onClick={runWorkflow} disabled={isRunning}>
                      {isRunning ? "Running workflow..." : "Run Full Workflow"}
                    </button>
                    <button
                      className="button secondary"
                      type="button"
                      onClick={async () => {
                        setLoadingLatest(true);
                        try {
                          const response = await fetch("/api/latest");
                          const data = await response.json();
                          if (data && data.runId) setResult(data as WorkflowResult);
                        } finally {
                          setLoadingLatest(false);
                        }
                      }}
                    >
                      Refresh Latest Run
                    </button>
                    <button
                      className="button secondary"
                      type="button"
                      onClick={async () => {
                        setIsMonitoring(true);
                        try {
                          const response = await fetch("/api/monitor", { method: "POST" });
                          const data = await response.json();
                          if (!response.ok) {
                            throw new Error(data?.message || "Monitoring check failed");
                          }
                          setResult((current) =>
                            current
                              ? {
                                  ...current,
                                  monitoring: data.monitoring
                                }
                              : current
                          );
                        } catch (monitorError) {
                          setError((monitorError as Error).message);
                        } finally {
                          setIsMonitoring(false);
                        }
                      }}
                      disabled={!latest || isMonitoring}
                    >
                      {isMonitoring ? "Checking monitoring..." : "Run Monitoring Check"}
                    </button>
                  </div>
                  {error ? <div className="tag bad">Error: {error}</div> : null}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="head">
                <div>
                  <h2>Generated Test Coverage</h2>
                  <div className="muted">Valid, invalid, boundary, negative, functional, and UI coverage.</div>
                </div>
                <div className="tag">{latest?.testCases.length || 0} cases</div>
              </div>
              <div className="body">
                {latest ? (
                  <div className="cards">
                    {latest.testCases.slice(0, 10).map((testCase) => (
                      <div className="card" key={testCase.id}>
                        <h4>{testCase.title}</h4>
                        <div className="chips" style={{ marginBottom: 8 }}>
                          <span className={`tag ${toTagColor(testCase.category)}`}>{testCase.category}</span>
                          <span className={`tag ${toTagColor(testCase.severity)}`}>{testCase.severity}</span>
                          <span className="tag">{testCase.module}</span>
                        </div>
                        <div className="muted">{testCase.steps.join(" • ")}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="muted">Run the workflow to generate test cases.</div>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="head">
                <div>
                  <h2>Scaffolded Project Tree</h2>
                  <div className="muted">Framework structure, helpers, configs, and CI templates.</div>
                </div>
                <div className="tag">{latest?.scaffold.files.length || 0} files</div>
              </div>
              <div className="body">
                <pre className="code">{latest?.scaffold.tree.join("\n") || "No scaffold generated yet."}</pre>
              </div>
            </div>
          </section>

          <section className="stack">
            <div className="panel">
              <div className="head">
                <div>
                  <h2>Execution Summary</h2>
                  <div className="muted">Passed, failed, skipped, healed, logs, and artifacts.</div>
                </div>
                <div className="tag">{latest?.execution.summary.total || 0} executed</div>
              </div>
              <div className="body">
                {summary ? (
                  <div className="summary">
                    <div className="metric-grid">
                      <div className="metric">
                        Passed
                        <span className="value good">{summary.passed}</span>
                      </div>
                      <div className="metric">
                        Failed
                        <span className="value bad">{summary.failed}</span>
                      </div>
                      <div className="metric">
                        Skipped
                        <span className="value warn">{summary.skipped}</span>
                      </div>
                      <div className="metric">
                        Healed
                        <span className="value">{summary.healed}</span>
                      </div>
                    </div>

                    <div className="cards">
                      {latest?.execution.cases.slice(0, 8).map((item) => (
                        <div className="timeline-item" key={item.id}>
                          <div>
                            <strong>{item.title}</strong>
                            <div className="muted">{item.reason}</div>
                          </div>
                          <span className={`tag ${toTagColor(item.status)}`}>{item.status}</span>
                        </div>
                      ))}
                    </div>

                    <pre className="code">{latest?.execution.logs.join("\n") || "No execution logs."}</pre>
                  </div>
                ) : (
                  <div className="muted">Execution report will appear here after the workflow runs.</div>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="head">
                <div>
                  <h2>Analysis Snapshot</h2>
                  <div className="muted">Modules, pages, forms, APIs, workflows, and validations.</div>
                </div>
                <div className="tag">{analysis?.success ? "Crawled" : "Pending"}</div>
              </div>
              <div className="body">
                {analysis ? (
                  <div className="cards">
                    <div className="metric-grid">
                      <div className="metric">
                        Modules
                        <span className="value">{analysis.summary.modules.length}</span>
                      </div>
                      <div className="metric">
                        Pages
                        <span className="value">{analysis.summary.pages}</span>
                      </div>
                      <div className="metric">
                        Forms
                        <span className="value">{analysis.summary.forms}</span>
                      </div>
                      <div className="metric">
                        APIs
                        <span className="value">{analysis.summary.apiEndpoints}</span>
                      </div>
                    </div>

                    <div className="chips">
                      {analysis.summary.modules.map((module) => (
                        <span className="chip" key={module}>
                          {module}
                        </span>
                      ))}
                    </div>

                    <div className="card">
                      <h4>Workflows</h4>
                      <div className="muted">{analysis.workflows.join(" • ") || "None inferred"}</div>
                    </div>

                    <div className="card">
                      <h4>Validations</h4>
                      <div className="muted">{analysis.validations.join(" • ") || "None inferred"}</div>
                    </div>
                  </div>
                ) : (
                  <div className="muted">The latest analysis will render here once a run completes.</div>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="head">
                <div>
                  <h2>Monitoring & GitHub</h2>
                  <div className="muted">Change detection, branch creation, commit history, and push automation.</div>
                </div>
                <div className="tag">{latest?.monitoring.frequency || "manual"}</div>
              </div>
              <div className="body">
                {latest ? (
                  <div className="cards">
                    <div className="card">
                      <h4>Change Set</h4>
                      <div className="muted">
                        Added modules: {latest.monitoring.changeSet.addedModules.join(", ") || "None"}
                      </div>
                      <div className="muted">
                        Added pages: {latest.monitoring.changeSet.addedPages.join(", ") || "None"}
                      </div>
                      <div className="muted">
                        Removed pages: {latest.monitoring.changeSet.removedPages.join(", ") || "None"}
                      </div>
                    </div>

                    <div className="card">
                      <h4>Git Status</h4>
                      <div className="muted">Branch: {latest.git.branch}</div>
                      <div className="muted">
                        Commit: {latest.git.committed ? "Created" : "Skipped"}
                      </div>
                      <div className="muted">
                        Push: {latest.git.pushed ? "Pushed to GitHub" : "Local only"}
                      </div>
                      <div className="muted">{latest.git.notes.join(" ")}</div>
                    </div>

                    <div className="card">
                      <h4>Scaffold Notes</h4>
                      <div className="muted">{latest.scaffold.compatibilityNotes.join(" ") || "No compatibility warnings."}</div>
                    </div>
                  </div>
                ) : (
                  <div className="muted">Monitoring deltas and git integration details appear after the workflow runs.</div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
