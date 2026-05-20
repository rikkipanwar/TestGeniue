import { z } from "zod";
import { runWorkflow } from "@/lib/workflow";

export const runtime = "nodejs";

const schema = z.object({
  url: z.string().url(),
  framework: z.enum([
    "Data Driven Framework",
    "Modular Driven Framework",
    "Hybrid Framework",
    "Behaviour Driven Framework (BDD)"
  ]),
  tool: z.enum(["Selenium", "Playwright", "Cypress"]),
  language: z.enum(["Java", "Python", "JavaScript / TypeScript"]),
  branchName: z.string().min(1),
  repoName: z.string().min(1),
  owner: z.string().min(1).optional().default(""),
  monitoringFrequency: z.enum(["daily", "weekly", "hourly", "manual"]),
  includeApiTests: z.boolean(),
  crossBrowser: z.boolean(),
  mobile: z.boolean(),
  useGithub: z.boolean(),
  githubToken: z.string().optional().default("")
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.parse(body);
  const result = await runWorkflow(
    {
      url: parsed.url,
      framework: parsed.framework,
      tool: parsed.tool,
      language: parsed.language,
      branchName: parsed.branchName,
      repoName: parsed.repoName,
      owner: parsed.owner,
      monitoringFrequency: parsed.monitoringFrequency,
      includeApiTests: parsed.includeApiTests,
      crossBrowser: parsed.crossBrowser,
      mobile: parsed.mobile,
      useGithub: parsed.useGithub
    },
    parsed.githubToken
  );

  return Response.json(result);
}

export async function GET() {
  return Response.json({
    ok: true,
    message: "POST a workflow payload to generate the testing automation project."
  });
}
