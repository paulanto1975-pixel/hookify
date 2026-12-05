import "server-only";

import { headers } from "next/headers";
import { getIdentity, requireIdentity } from "../../cursor/identity.js";

export type Viewer = {
  simulated: boolean;
  sub: string;
  name: string;
  stage: "production" | "preview";
  kind: "person" | "key";
};

type RawIdentity = {
  verified?: boolean;
  simulated?: boolean;
  sub?: string;
  name?: string;
  stage?: string;
  kind?: string;
};

function asViewer(identity: RawIdentity): Viewer | null {
  if (!identity.verified || typeof identity.sub !== "string" || identity.sub === "") return null;
  return {
    simulated: Boolean(identity.simulated),
    sub: identity.sub,
    name: typeof identity.name === "string" ? identity.name : "",
    stage: identity.stage === "preview" ? "preview" : "production",
    kind: identity.kind === "key" ? "key" : "person",
  };
}

// Preview traffic is stored apart from production so a preview host cannot read live audits.
export function ownerKey(viewer: Viewer): string {
  return `${viewer.stage}:${viewer.sub}`;
}

export async function currentViewer(): Promise<Viewer | null> {
  try {
    const headerList = await headers();
    const identity = (await getIdentity(headerList)) as RawIdentity;
    return asViewer(identity);
  } catch (error) {
    console.error(error instanceof Error ? error.name : "identity");
    return null;
  }
}

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    identity.headers.set("cache-control", "private, no-store");
    return identity;
  }
  const viewer = asViewer(identity as RawIdentity);
  if (!viewer) {
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  return viewer;
}
