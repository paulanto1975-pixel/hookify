import { NewAuditForm } from "../../components/new-audit-form";
import { sampleAuditId } from "../../../src/lib/audits";
import { DISCLOSURE, LIVE_SETUP_MESSAGE } from "../../../src/lib/copy";
import { liveConfigured } from "../../../src/lib/keys";
import { currentViewer, ownerKey } from "../../../src/lib/viewer";
import { SignedOut } from "../../components/signed-out";

export const dynamic = "force-dynamic";

export default async function NewAuditPage() {
  const viewer = await currentViewer();
  if (!viewer) return <SignedOut />;
  const owner = ownerKey(viewer);

  return (
    <main className="stack">
      <div className="pagehead">
        <p className="eyebrow">New audit</p>
        <h1>Read a site.</h1>
        <p className="lede">
          Start with the store or product URL. Add up to three competitors if you want their claims in the mix.
        </p>
      </div>
      <NewAuditForm
        live={liveConfigured()}
        disclosure={DISCLOSURE}
        setupMessage={LIVE_SETUP_MESSAGE}
        sampleHref={`/audits/${sampleAuditId(owner)}`}
      />
    </main>
  );
}
