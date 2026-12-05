import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportView } from "../../components/report-view";
import { RerunButton } from "../../components/rerun-button";
import { RunDriver } from "../../components/run-driver";
import { SignedOut } from "../../components/signed-out";
import { getAudit, listRuns } from "../../../src/lib/audits";
import { LIVE_SETUP_MESSAGE } from "../../../src/lib/copy";
import { formatWhen } from "../../../src/lib/format";
import { liveConfigured } from "../../../src/lib/keys";
import { validateReport } from "../../../src/lib/report";
import { checkPublicHttpsUrl, hostLabel } from "../../../src/lib/urls";
import { currentViewer, ownerKey } from "../../../src/lib/viewer";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ run?: string }>;
}) {
  const viewer = await currentViewer();
  if (!viewer) return <SignedOut />;
  const { id } = await params;
  const query = await searchParams;
  const owner = ownerKey(viewer);
  const audit = await getAudit(owner, id);
  if (!audit) notFound();
  const runs = await listRuns(owner, id);
  const latest = runs[0];
  if (!latest) notFound();
  const selected = runs.find((run) => run.id === query.run) ?? latest;
  const readyRuns = runs.filter((run) => run.status === "ready");
  const validated =
    selected.baseline && selected.status === "ready"
      ? validateReport({ baseline: selected.baseline, angles: selected.angles ?? [] }, selected.evidence)
      : null;
  const running = latest.status === "reading" || latest.status === "researching" || latest.status === "synthesizing";

  return (
    <main className="stack">
      <div className="pagehead">
        <p className="eyebrow">{audit.sample ? "Sample" : "Audit"}</p>
        <h1>{hostLabel(audit.brandUrl)}</h1>
        <p className="muted">
          <External href={audit.brandUrl} />
          {audit.competitorUrls.length > 0 ? " · " : ""}
          {audit.competitorUrls.map((url, index) => (
            <span key={url}>
              {index > 0 ? ", " : ""}
              <External href={url} />
            </span>
          ))}
        </p>
      </div>
      {running || latest.status === "failed" ? (
        <RunDriver auditId={audit.id} runId={latest.id} status={latest.status} error={latest.error} />
      ) : null}
      {selected.id !== latest.id ? (
        <p>
          <Link href={`/audits/${audit.id}`}>Back to the latest run</Link>
        </p>
      ) : null}
      {validated?.ok ? (
        <ReportView report={validated.report} evidence={selected.evidence} sample={selected.sample} />
      ) : null}
      {selected.status === "ready" && validated && !validated.ok ? (
        <p className="error">This run saved a report the app could not read.</p>
      ) : null}
      {latest.status === "ready" && !audit.sample && liveConfigured() ? <RerunButton auditId={audit.id} /> : null}
      {latest.status === "ready" && !audit.sample && !liveConfigured() ? <p className="note">{LIVE_SETUP_MESSAGE}</p> : null}
      {readyRuns.length > 1 ? (
        <section className="stack">
          <h2>Earlier runs</h2>
          <ul className="earlier">
            {readyRuns.map((run) => (
              <li key={run.id}>
                <Link href={run.id === latest.id ? `/audits/${audit.id}` : `/audits/${audit.id}?run=${run.id}`}>
                  {formatWhen(run.createdAt)}
                  {run.id === selected.id ? " · showing" : ""}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

function External({ href }: { href: string }) {
  const checked = checkPublicHttpsUrl(href);
  if (!checked.ok) return <span>{href}</span>;
  return (
    <a href={checked.url} target="_blank" rel="noreferrer">
      {hostLabel(checked.url)}
    </a>
  );
}
