import { analyzeApplication } from "@/lib/analyzer";
import { runMonitoringCycle } from "@/lib/monitor";
import { getLatestWorkflowResult } from "@/lib/workflow";
import { stateRoot } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST() {
  const latest = await getLatestWorkflowResult();
  if (!latest) {
    return Response.json({ message: "Run the workflow first." }, { status: 400 });
  }

  const analysis = await analyzeApplication(latest.config.url);
  const monitoring = await runMonitoringCycle(stateRoot, latest.config, analysis);
  return Response.json({ monitoring, analysis });
}
