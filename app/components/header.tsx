import Link from "next/link";

export function Header({ viewer }: { viewer: { name: string; simulated: boolean } | null }) {
  return (
    <header className="topbar">
      <div className="brandblock">
        <Link href="/" className="mark">
          Hookify
        </Link>
        <p className="kicker">A baseline of the voice you already have, then other ways in.</p>
      </div>
      {viewer ? (
        <div className="topactions">
          <Link className="button" href="/audits/new">
            New audit
          </Link>
          <p className="viewer">
            {viewer.simulated
              ? "Local preview. This viewer is simulated, not a signed-in account."
              : viewer.name || "Signed in"}
          </p>
        </div>
      ) : null}
    </header>
  );
}
