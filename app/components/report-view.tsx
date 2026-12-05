import { HookLine } from "./hook-line";
import { kindLabel, useOnLabel } from "../../src/lib/format";
import type { Evidence, Report } from "../../src/lib/report";
import { checkPublicHttpsUrl } from "../../src/lib/urls";

export function ReportView({
  report,
  evidence,
  sample,
}: {
  report: Report;
  evidence: Evidence[];
  sample: boolean;
}) {
  const { baseline, angles } = report;
  return (
    <div className="stack">
      {sample ? (
        <p className="note">This is stored sample data, not a live read of a store.</p>
      ) : (
        <p className="note">
          Each claim sits with the excerpt it came from. Live runs send those page URLs to Tavily and the excerpts to OpenAI. Your email is not included.
        </p>
      )}
      <p className="lede">{baseline.product}</p>
      <div className="report-grid">
        <section className="panel">
          <h2>Voice</h2>
          <p>{baseline.voice.summary}</p>
          <ul className="traits">
            {baseline.voice.traits.map((trait) => (
              <li key={trait}>{trait}</li>
            ))}
          </ul>
          {baseline.voice.evidenceIds.map((id) => (
            <SourceNote key={id} id={id} evidence={evidence} />
          ))}
        </section>
        <aside className="panel">
          <h2>Who it's for</h2>
          <p>{baseline.audience}</p>
          <h3>Offer</h3>
          <p>{baseline.offer}</p>
        </aside>
      </div>
      <section className="panel">
        <h2>Tactics on the site</h2>
        {baseline.tactics.length === 0 ? <p>No tactic was visible in the pages we read.</p> : null}
        {baseline.tactics.map((tactic) => (
          <div key={`${tactic.name}-${tactic.evidenceId}`} className="stack">
            <div>
              <h3>{tactic.name}</h3>
              <p>{tactic.detail}</p>
            </div>
            <SourceNote id={tactic.evidenceId} evidence={evidence} />
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Hooks you already use</h2>
        <ul className="hooks">
          {baseline.currentHooks.map((hook) => (
            <HookLine key={hook.text} text={hook.text} />
          ))}
        </ul>
        {baseline.currentHooks.map((hook) => (
          <SourceNote key={`${hook.evidenceId}-${hook.text}`} id={hook.evidenceId} evidence={evidence} />
        ))}
      </section>
      <section className="panel">
        <h2>What the outside research adds</h2>
        {baseline.gaps.length === 0 ? <p>The outside sources did not add a gap the site leaves unsaid.</p> : null}
        {baseline.gaps.map((gap) => (
          <div key={gap.text} className="stack">
            <p>{gap.text}</p>
            {gap.evidenceIds.map((id) => (
              <SourceNote key={id} id={id} evidence={evidence} />
            ))}
          </div>
        ))}
      </section>
      <section className="stack">
        <h2>Other angles</h2>
        {angles.length === 0 ? (
          <p>The pages and search results did not support a separate angle.</p>
        ) : (
          <div className="angles">
            {angles.map((angle, index) => (
              <article key={angle.name} className="panel angle">
                <div className="anglehead">
                  <h3>
                    {String(index + 1).padStart(2, "0")} {angle.name}
                  </h3>
                  <span className="pill">{useOnLabel(angle.useOn)}</span>
                </div>
                <p>{angle.insight}</p>
                <p className="muted">{angle.differs}</p>
                <ul className="hooks">
                  {angle.hooks.map((hook) => (
                    <HookLine key={hook} text={hook} />
                  ))}
                </ul>
                {angle.evidenceIds.map((id) => (
                  <SourceNote key={id} id={id} evidence={evidence} />
                ))}
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="panel">
        <h2>Sources</h2>
        <div className="stack">
          {evidence.map((item) => (
            <SourceNote key={item.id} id={item.id} evidence={evidence} />
          ))}
        </div>
      </section>
    </div>
  );
}

function SourceNote({ id, evidence }: { id: string; evidence: Evidence[] }) {
  const item = evidence.find((entry) => entry.id === id);
  if (!item) return null;
  const href = checkPublicHttpsUrl(item.url);
  return (
    <blockquote className="source">
      <p>{item.excerpt}</p>
      <footer>
        <span className="kind">{kindLabel(item.kind)}</span>
        {href.ok ? (
          <a href={href.url} target="_blank" rel="noreferrer">
            {item.title}
          </a>
        ) : (
          <span>{item.title}</span>
        )}
      </footer>
    </blockquote>
  );
}
