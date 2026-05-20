import { getLatestWorkflowResult } from "@/lib/workflow";

export const runtime = "nodejs";

export async function GET() {
  const result = await getLatestWorkflowResult();
  return Response.json(result ?? { ok: false, message: "No workflow has been run yet." });
}
