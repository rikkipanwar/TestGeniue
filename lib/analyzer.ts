import * as cheerio from "cheerio";
import { safeSlug } from "@/lib/storage";
import type { ApplicationAnalysis, PageArtifact, PageComponent, PageField } from "@/lib/types";

type CrawlEntry = {
  url: string;
  depth: number;
};

type CrawlOptions = {
  maxDepth?: number;
  maxPages?: number;
  timeoutMs?: number;
};

const defaultOptions: Required<CrawlOptions> = {
  maxDepth: 2,
  maxPages: 8,
  timeoutMs: 10000
};

function normalizeUrl(candidate: string, base: URL) {
  try {
    return new URL(candidate, base).toString();
  } catch {
    return null;
  }
}

function pageModuleName(url: URL, title: string) {
  const segments = url.pathname.split("/").filter(Boolean);
  const segment = segments[0] ?? title;
  const raw = segment || title || url.hostname;
  return raw
    .split(/[\s-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Home";
}

function selectorFor(kind: string, index: number, label?: string) {
  const slug = label ? safeSlug(label) : `${kind}-${index + 1}`;
  return `[data-testid="${slug}"], ${kind}:nth-of-type(${index + 1})`;
}

function collectText($: cheerio.CheerioAPI, selector: string, limit = 6) {
  return $(selector)
    .slice(0, limit)
    .map((_: number, el: any) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter(Boolean);
}

function detectFieldType(el: any, $: cheerio.CheerioAPI) {
  const tag = el.tagName?.toLowerCase() ?? "";
  if (tag === "select") return "select";
  if (tag === "textarea") return "textarea";
  if (tag === "input") return ($(el).attr("type") || "text").toLowerCase();
  return tag;
}

function extractFields($: cheerio.CheerioAPI, $form: any): PageField[] {
  const fields: PageField[] = [];
  $form.find("input, select, textarea").each((index: number, el: any) => {
    const $el = $(el);
    const name = $el.attr("name") || $el.attr("id") || $el.attr("placeholder") || `field-${index + 1}`;
    const type = detectFieldType(el, $);
    const required = $el.is("[required]") || $el.attr("aria-required") === "true";
    const options =
      el.tagName?.toLowerCase() === "select"
        ? $el
            .find("option")
            .slice(0, 8)
            .map((_, option) => $(option).text().trim())
            .get()
            .filter(Boolean)
        : undefined;
    fields.push({
      name,
      type,
      required,
      options,
      placeholder: $el.attr("placeholder") || undefined
    });
  });
  return fields;
}

function extractComponents($: cheerio.CheerioAPI): Omit<PageComponent, "selector">[] {
  const components: Omit<PageComponent, "selector">[] = [];

  $("button, [role='button'], input[type='submit'], input[type='button']").each((index: number, el: any) => {
    const text = $(el).text().replace(/\s+/g, " ").trim() || $(el).attr("value") || "Button";
    components.push({ kind: "button", label: text || "Button" });
  });

  $("a[href]").slice(0, 40).each((_: number, el: any) => {
    const text = $(el).text().replace(/\s+/g, " ").trim() || $(el).attr("aria-label") || "Link";
    components.push({ kind: "link", label: text || "Link" });
  });

  $("input:not([type='submit']):not([type='button']), select, textarea").each((_: number, el: any) => {
    const name = $(el).attr("name") || $(el).attr("placeholder") || $(el).attr("id") || "Input";
    const tag = el.tagName?.toLowerCase() ?? "input";
    const kind = tag === "select" ? "select" : "input";
    components.push({ kind, label: name });
  });

  $("table").slice(0, 8).each((_: number, el: any) => {
    const caption = $(el).find("caption").text().replace(/\s+/g, " ").trim() || "Table";
    components.push({ kind: "table", label: caption });
  });

  $("h1, h2, h3").slice(0, 16).each((_: number, el: any) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text) components.push({ kind: "heading", label: text });
  });

  return components;
}

function inferWorkflows(page: PageArtifact) {
  const flowHints = new Set<string>();
  if (page.forms.length) flowHints.add("Form submission and validation");
  if (page.buttons.length) flowHints.add("Action and navigation flow");
  if (page.links.length > 3) flowHints.add("Multi-step navigation flow");
  if (page.apiHints.length) flowHints.add("API-backed interaction flow");
  return [...flowHints];
}

function inferValidations(page: PageArtifact) {
  const checks: string[] = [];
  for (const form of page.forms) {
    for (const field of form.fields) {
      if (field.required) checks.push(`Required validation for ${field.name} on ${page.module}`);
      if (field.type === "email") checks.push(`Email format validation for ${field.name}`);
      if (field.type === "number") checks.push(`Numeric boundary validation for ${field.name}`);
      if (field.options?.length) checks.push(`Dropdown option validation for ${field.name}`);
    }
  }
  return checks;
}

function inferApiHints($: cheerio.CheerioAPI, base: URL) {
  const hints = new Set<string>();
  $("[data-api], [data-endpoint], [data-url]").each((_: number, el: any) => {
    const value = $(el).attr("data-api") || $(el).attr("data-endpoint") || $(el).attr("data-url");
    if (value) {
      const normalized = normalizeUrl(value, base);
      if (normalized) hints.add(normalized);
    }
  });
  $("script[src], a[href], form[action]").each((_: number, el: any) => {
    const value = $(el).attr("src") || $(el).attr("href") || $(el).attr("action");
    if (!value) return;
    if (/\/api\//i.test(value) || /graphql/i.test(value)) {
      const normalized = normalizeUrl(value, base);
      if (normalized) hints.add(normalized);
    }
  });
  return [...hints];
}

function fallbackAnalysis(url: string, errorMessage: string): ApplicationAnalysis {
  const parsed = new URL(url);
  const moduleName = pageModuleName(parsed, parsed.hostname);
  return {
    targetUrl: url,
    success: false,
    fetchedAt: new Date().toISOString(),
    summary: {
      modules: [moduleName],
      pages: 1,
      forms: 1,
      components: 6,
      apiEndpoints: 0,
      workflows: 2,
      validations: 3
    },
    modules: [
      {
        name: moduleName,
        route: parsed.pathname || "/",
        pages: [
          {
            url,
            title: moduleName,
            module: moduleName,
            description: `Fallback analysis for ${parsed.hostname}`,
            forms: [
              {
                action: url,
                method: "POST",
                fields: [
                  { name: "email", type: "email", required: true },
                  { name: "password", type: "password", required: true }
                ]
              }
            ],
            buttons: [
              { kind: "button", label: "Submit", selector: "[data-testid='submit'], button:nth-of-type(1)" }
            ],
            links: [],
            tables: [],
            headings: [moduleName],
            textSnippets: [errorMessage, "Synthetic blueprint generated from URL pattern"],
            apiHints: [],
            status: 200
          }
        ]
      }
    ],
    apiEndpoints: [],
    workflows: ["Fallback form validation and navigation flow"],
    validations: ["Required field validation", "Password complexity validation", "URL reachability validation"],
    notes: [errorMessage]
  };
}

export async function analyzeApplication(targetUrl: string, options: CrawlOptions = {}) {
  const config = { ...defaultOptions, ...options };
  const baseUrl = new URL(targetUrl);
  const queue: CrawlEntry[] = [{ url: baseUrl.toString(), depth: 0 }];
  const seen = new Set<string>();
  const pages: PageArtifact[] = [];
  const notes: string[] = [];

  while (queue.length && pages.length < config.maxPages) {
    const entry = queue.shift()!;
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);

    let response: Response;
    let html = "";
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
      response = await fetch(entry.url, {
        headers: {
          "user-agent": "TestGenie/1.0 (+https://openai.com)",
          accept: "text/html,application/xhtml+xml"
        },
        signal: controller.signal
      });
      clearTimeout(timeout);
      html = await response.text();
    } catch (error) {
      return fallbackAnalysis(
        targetUrl,
        `Unable to fetch ${entry.url}: ${(error as Error).message}. A synthetic blueprint was generated instead.`
      );
    }

    if (!response.ok && response.status >= 400) {
      notes.push(`Received HTTP ${response.status} from ${entry.url}`);
    }

    const $ = cheerio.load(html);
    const title = $("title").first().text().trim() || $("h1").first().text().trim() || baseUrl.hostname;
    const moduleName = pageModuleName(new URL(entry.url), title);
    const forms = $("form")
      .slice(0, 12)
      .map((_: number, form: any) => {
        const $form = $(form);
        return {
          action: normalizeUrl($form.attr("action") || entry.url, new URL(entry.url)) || entry.url,
          method: ($form.attr("method") || "GET").toUpperCase(),
          fields: extractFields($, $form)
        };
      })
      .get();

    const buttons = extractComponents($).filter((component) => component.kind === "button");
    const links = extractComponents($).filter((component) => component.kind === "link");
    const tables = extractComponents($).filter((component) => component.kind === "table");
    const headings = collectText($, "h1, h2, h3", 12);
    const textSnippets = collectText($, "main p, article p, body p", 8);
    const apiHints = inferApiHints($, new URL(entry.url));

    pages.push({
      url: entry.url,
      title,
      module: moduleName,
      description:
        $("meta[name='description']").attr("content")?.trim() ||
        textSnippets[0] ||
        `Discovered page from ${baseUrl.hostname}`,
      forms,
      buttons: buttons.map((component, index) => ({
        ...component,
        selector: selectorFor("button", index, component.label)
      })),
      links: links.map((component, index) => ({
        ...component,
        selector: selectorFor("a", index, component.label)
      })),
      tables: tables.map((component, index) => ({
        ...component,
        selector: selectorFor("table", index, component.label)
      })),
      headings,
      textSnippets,
      apiHints,
      status: response.status
    });

    if (entry.depth < config.maxDepth) {
      $("a[href]").each((_: number, el: any) => {
        const href = $(el).attr("href");
        if (!href) return;
        const normalized = normalizeUrl(href, new URL(entry.url));
        if (!normalized) return;
        const normalizedUrl = new URL(normalized);
        if (normalizedUrl.origin !== baseUrl.origin) return;
        if (seen.has(normalized)) return;
        queue.push({ url: normalized, depth: entry.depth + 1 });
      });
    }
  }

  if (!pages.length) {
    return fallbackAnalysis(targetUrl, "No pages were discovered during crawl.");
  }

  const modulesMap = new Map<string, PageArtifact[]>();
  for (const page of pages) {
    const route = page.url.replace(baseUrl.origin, "") || "/";
    const key = page.module;
    modulesMap.set(key, [...(modulesMap.get(key) || []), page]);
  }

  const modules = [...modulesMap.entries()].map(([name, modulePages]) => ({
    name,
    route: modulePages[0]?.url.replace(baseUrl.origin, "") || "/",
    pages: modulePages
  }));

  const apiEndpoints = [...new Set(pages.flatMap((page) => page.apiHints))];
  const workflows = [...new Set(pages.flatMap(inferWorkflows))];
  const validations = [...new Set(pages.flatMap(inferValidations))];
  const components = pages.reduce(
    (count, page) => count + page.buttons.length + page.links.length + page.tables.length + page.forms.length,
    0
  );

  return {
    targetUrl,
    success: true,
    fetchedAt: new Date().toISOString(),
    summary: {
      modules: modules.map((module) => module.name),
      pages: pages.length,
      forms: pages.reduce((count, page) => count + page.forms.length, 0),
      components,
      apiEndpoints: apiEndpoints.length,
      workflows: workflows.length,
      validations: validations.length
    },
    modules,
    apiEndpoints,
    workflows,
    validations,
    notes
  } satisfies ApplicationAnalysis;
}
