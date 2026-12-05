import { createAudit } from "../../../src/lib/audits";
import { logSafe } from "../../../src/lib/db";
import { assertAppRequest, json, readJson } from "../../../src/lib/http";
import { parseAuditInput } from "../../../src/lib/urls";
import { ownerKey, requireViewer } from "../../../src/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const refused = assertAppRequest(request);
  if (refused) return refused;
  const body = await readJson(request);
  if (body instanceof Response) return body;
  const parsed = parseAuditInput(body);
  if (!parsed.ok) return json({ message: parsed.error }, 400);
  try {
    const created = await createAudit(ownerKey(viewer), parsed.brandUrl, parsed.competitorUrls);
    if (!created.ok) return json({ message: created.message }, created.status);
    return json({ id: created.id, runId: created.runId }, 201);
  } catch (error) {
    logSafe(error);
    return json({ message: "The audit could not be saved." }, 500);
  }
}
