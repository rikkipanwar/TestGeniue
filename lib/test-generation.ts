import { safeSlug } from "@/lib/storage";
import type { ApplicationAnalysis, TestCase } from "@/lib/types";

function choosePrimaryForm(page: ApplicationAnalysis["modules"][number]["pages"][number]) {
  return page.forms[0] || null;
}

function fieldFocusText(page: ApplicationAnalysis["modules"][number]["pages"][number]) {
  const form = choosePrimaryForm(page);
  return form?.fields.map((field) => field.name).join(", ") || "core page controls";
}

function makeCase(
  title: string,
  category: TestCase["category"],
  module: string,
  pageUrl: string,
  severity: TestCase["severity"],
  steps: string[],
  assertions: string[],
  locatorStrategy: string[],
  selfHealingHints: string[],
  data: Record<string, string | number | boolean> = {}
): TestCase {
  return {
    id: safeSlug(`${module}-${category}-${title}`),
    title,
    category,
    severity,
    module,
    pageUrl,
    preconditions: ["Target application is reachable", `Module ${module} is available`],
    steps,
    assertions,
    data,
    locatorStrategy,
    selfHealingHints
  };
}

export function generateTestCases(analysis: ApplicationAnalysis): TestCase[] {
  const cases: TestCase[] = [];

  for (const module of analysis.modules) {
    for (const page of module.pages) {
      const form = choosePrimaryForm(page);
      const focus = fieldFocusText(page);

      cases.push(
        makeCase(
          `Load ${page.title}`,
          "functional",
          module.name,
          page.url,
          "high",
          [`Navigate to ${page.url}`, "Verify the page loads without client-side errors"],
          [`The page title or heading contains ${page.title}`, "The page renders a stable main content area"],
          [`page heading`, `main landmark`, `title contains ${page.title}`],
          [`Re-match headings containing ${page.title}`, `Fallback to module route ${module.route}`]
        )
      );

      if (page.buttons.length) {
        cases.push(
          makeCase(
            `Validate primary action on ${page.title}`,
            "ui",
            module.name,
            page.url,
            "medium",
            [`Open ${page.url}`, `Click the primary action button (${page.buttons[0].label})`],
            ["The action is clickable", "The workflow proceeds or exposes a validation state"],
            [page.buttons[0].selector, `button text ${page.buttons[0].label}`],
            [`Heal by button text ${page.buttons[0].label}`, `Use nearest interactive control in ${page.title}`]
          )
        );
      }

      if (form) {
        cases.push(
          makeCase(
            `Submit valid data on ${page.title}`,
            "valid",
            module.name,
            page.url,
            "critical",
            [
              `Open ${page.url}`,
              `Populate ${focus} with valid values`,
              `Submit the form`
            ],
            ["The form submits successfully", "Success message or navigation occurs"],
            [form.fields.map((field) => field.name).join(" | "), "form element", "submit button"],
            [`Focus on ${form.fields[0]?.name || "primary field"}`, "Re-identify submit button from form action"],
            Object.fromEntries(
              form.fields.map((field) => [
                field.name,
                field.type === "email"
                  ? "user@example.com"
                  : field.type === "number"
                    ? 42
                    : field.type === "checkbox"
                      ? true
                      : field.options?.[0] || "sample-value"
              ])
            )
          )
        );

        cases.push(
          makeCase(
            `Reject invalid data on ${page.title}`,
            "invalid",
            module.name,
            page.url,
            "high",
            [
              `Open ${page.url}`,
              `Submit malformed or empty data for ${focus}`,
              `Observe validation errors`
            ],
            ["Inline validation is shown", "Submission is blocked"],
            [form.fields.map((field) => field.name).join(" | "), "validation messages"],
            [`Search error text near ${page.title}`, "Fallback to field labels and aria-describedby"],
            Object.fromEntries(form.fields.map((field) => [field.name, ""]))
          )
        );

        cases.push(
          makeCase(
            `Boundary values for ${page.title}`,
            "boundary",
            module.name,
            page.url,
            "medium",
            [
              `Open ${page.url}`,
              `Enter minimum and maximum allowed values for ${focus}`,
              "Validate behavior at the edges"
            ],
            ["Minimum and maximum values are accepted or correctly rejected"],
            [form.fields.map((field) => field.name).join(" | "), "range hints"],
            ["Heal based on surrounding label text", "Use boundary metadata from input attributes"],
            Object.fromEntries(
              form.fields.map((field) => [
                field.name,
                field.type === "number" ? 0 : field.type === "text" ? "A".repeat(256) : "boundary-value"
              ])
            )
          )
        );

        cases.push(
          makeCase(
            `Negative validation for ${page.title}`,
            "negative",
            module.name,
            page.url,
            "high",
            [
              `Open ${page.url}`,
              `Inject unexpected characters and malformed payloads for ${focus}`,
              "Assert the application rejects unsafe input"
            ],
            ["Application preserves security and validation rules"],
            [form.fields.map((field) => field.name).join(" | "), "security markers", "error banners"],
            ["Heal by security-related labels", "Re-derive field selectors from labels and placeholders"],
            Object.fromEntries(
              form.fields.map((field) => [field.name, field.type === "email" ? "not-an-email" : "<script>alert(1)</script>"])
            )
          )
        );
      }

      if (page.tables.length) {
        cases.push(
          makeCase(
            `Verify table data on ${page.title}`,
            "edge",
            module.name,
            page.url,
            "medium",
            [`Open ${page.url}`, "Inspect table headers and row rendering", "Confirm sort/pagination controls if present"],
            ["Tabular data renders consistently", "Row/column structure is accessible"],
            [page.tables[0].selector, "table caption", "aria table"],
            [`Heal using table caption ${page.tables[0].label}`, "Rebuild locator from the nearest semantic table"],
            { table: page.tables[0].label }
          )
        );
      }

      if (page.links.length) {
        cases.push(
          makeCase(
            `Navigation flow from ${page.title}`,
            "functional",
            module.name,
            page.url,
            "medium",
            [`Open ${page.url}`, `Click ${page.links[0].label}`, "Confirm navigation target loads"],
            ["The next page route is reachable", "Back navigation works"],
            [page.links[0].selector, `link text ${page.links[0].label}`],
            [`Re-identify link text ${page.links[0].label}`, "Fallback to closest anchor in the same module"]
          )
        );
      }
    }
  }

  if (analysis.apiEndpoints.length) {
    cases.push(
      makeCase(
        "Validate API contract coverage",
        "functional",
        "API Layer",
        analysis.targetUrl,
        "critical",
        ["Call discovered endpoints with representative data", "Verify response schema and status codes"],
        ["The API responds with expected status and payload shape"],
        analysis.apiEndpoints,
        ["Use response schema comparison", "Fallback to endpoint discovery from network hints"],
        { endpoints: analysis.apiEndpoints.length }
      )
    );
  }

  if (!cases.length) {
    cases.push(
      makeCase(
        "Basic smoke check",
        "functional",
        "Application",
        analysis.targetUrl,
        "high",
        ["Open the application", "Verify page load and core navigation"],
        ["Application loads and exposes at least one visible module"],
        ["body", "main"],
        ["Re-run discovery and increase crawl depth"]
      )
    );
  }

  return cases;
}
