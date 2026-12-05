"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const STEPS = [
  { id: "reading", label: "Reading your site and competitor pages" },
  { id: "researching", label: "Searching reviews, alternatives, and category language" },
  { id: "synthesizing", label: "Writing and saving the baseline and angles" },
] as const;

function rank(status: string) {
  if (status === "reading") return 0;
  if (status === "researching") return 1;
  if (status === "synthesizing") return 2;
  if (status === "ready") return 3;
  return -1;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function RunDriver({
  auditId,
  runId,
  status,
  error,
}: {
  auditId: string;
  runId: string;
  status: string;
  error: string | null;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
  const [message, setMessage] = useState(error);
  const [pending, setPending] = useState(false);
  const active = current === "reading" || current === "researching" || current === "synthesizing";

  useEffect(() => {
    setCurrent(status);
    setMessage(error);
  }, [status, error, runId]);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    const started = Date.now();

    const loop = async () => {
      while (!stopped && Date.now() - started < 180_000) {
        let response: Response;
        try {
          response = await fetch(`/api/audits/${auditId}/runs/${runId}/step`, {
            method: "POST",
            headers: { "x-hookify-request": "1" },
          });
        } catch {
          if (!stopped) setMessage("The connection dropped. Refresh to keep going.");
          return;
        }
        const data = (await response.json()) as {
          status?: string;
          error?: string | null;
          message?: string;
        };
        if (response.status === 409) {
          await sleep(1200);
          continue;
        }
        if (!response.ok) {
          if (!stopped) setMessage(data.message ?? "The run stopped.");
          return;
        }
        const next = data.status ?? "failed";
        if (!stopped) {
          setCurrent(next);
          setMessage(data.error ?? null);
        }
        if (next === "ready" || next === "failed") {
          router.refresh();
          return;
        }
      }
      if (!stopped) setMessage("This is taking longer than usual. Refresh to keep going.");
    };

    void loop();
    return () => {
      stopped = true;
    };
  }, [active, auditId, runId, router]);

  const place = rank(current);

  return (
    <section className="panel" aria-live="polite">
      <h2>{current === "failed" ? "The run stopped" : "Working through the audit"}</h2>
      <ol className="steps">
        {STEPS.map((step, index) => (
          <li key={step.id} data-state={place === index ? "now" : place > index ? "done" : "wait"}>
            {step.label}
          </li>
        ))}
      </ol>
      {message ? <p className="error">{message}</p> : null}
      {current === "failed" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setPending(true);
            void fetch(`/api/audits/${auditId}/runs/${runId}/step`, {
              method: "POST",
              headers: { "x-hookify-request": "1" },
            })
              .then(async (response) => {
                const data = (await response.json()) as { status?: string; error?: string | null; message?: string };
                if (response.status === 409) return;
                if (!response.ok) {
                  setMessage(data.message ?? "The run stopped.");
                  return;
                }
                setCurrent(data.status ?? "failed");
                setMessage(data.error ?? null);
                if (data.status === "ready" || data.status === "failed") router.refresh();
              })
              .catch(() => setMessage("The connection dropped. Refresh to keep going."))
              .finally(() => setPending(false));
          }}
        >
          {pending ? "Retrying" : "Retry"}
        </button>
      ) : null}
    </section>
  );
}
