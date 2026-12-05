import { createRun } from "../../../../../src/lib/audits";
import { logSafe } from "../../../../../src/lib/db";
import { assertAppRequest, json } from "../../../../../src/lib/http";
import { ownerKey, requireViewer } from "../../../../../src/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const refused = assertAppRequest(request);
  if (refused) return refused;
  const { id } = await context.params;
  try {
    const created = await createRun(ownerKey(viewer), id);
    if (!created.ok) return json({ message: created.message }, created.status);
    return json({ runId: created.runId }, 201);
  } catch (error) {
    logSafe(error);
    return json({ message: "The run could not be saved." }, 500);
  }
}
