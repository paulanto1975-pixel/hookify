import Link from "next/link";
import { listAudits } from "../src/lib/audits";
import { DISCLOSURE } from "../src/lib/copy";
import { formatWhen, statusLabel } from "../src/lib/format";
import { hostLabel } from "../src/lib/urls";
import { currentViewer, ownerKey } from "../src/lib/viewer";
import { SignedOut } from "./components/signed-out";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const viewer = await currentViewer();
  if (!viewer) return <SignedOut />;
  const audits = await listAudits(ownerKey(viewer));

  return (
    <main className="stack">
      <div className="pagehead">
        <h1>Audits</h1>
        <p className="lede">
          Paste a store or product URL. Hookify reads the page, any competitor URLs you add, and public search for review themes and category language.
        </p>
      </div>
      <ul className="cards">
        {audits.map((audit) => (
          <li key={audit.id}>
            <Link className="card" href={`/audits/${audit.id}`}>
              <div className="cardtop">
                <h2>{hostLabel(audit.brandUrl)}</h2>
                <span className="pill" data-status={audit.sample ? "sample" : audit.status}>
                  {statusLabel(audit.status, audit.sample)}
                </span>
              </div>
              <p className="muted">{formatWhen(audit.createdAt)}</p>
              {audit.error ? <p className="error">{audit.error}</p> : null}
            </Link>
          </li>
        ))}
      </ul>
      <p className="disclosure">{DISCLOSURE}</p>
    </main>
  );
}
