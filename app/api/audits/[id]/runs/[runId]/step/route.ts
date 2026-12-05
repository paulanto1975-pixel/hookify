import { logSafe } from "../../../../../../../src/lib/db";
import { assertAppRequest, json } from "../../../../../../../src/lib/http";
import { advanceRun } from "../../../../../../../src/lib/pipeline";
import { ownerKey, requireViewer } from "../../../../../../../src/lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; runId: string }> },
) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const refused = assertAppRequest(request);
  if (refused) return refused;
  const { id, runId } = await context.params;
  try {
    const result = await advanceRun(ownerKey(viewer), id, runId);
    return json(result.body, result.http);
  } catch (error) {
    logSafe(error);
    return json({ message: "The step could not be saved." }, 500);
  }
}
