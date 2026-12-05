"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewAuditForm({
  live,
  disclosure,
  setupMessage,
  sampleHref,
}: {
  live: boolean;
  disclosure: string;
  setupMessage: string;
  sampleHref: string;
}) {
  const router = useRouter();
  const [brandUrl, setBrandUrl] = useState("");
  const [competitors, setCompetitors] = useState(["", "", ""]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (!live || pending) return;
        setPending(true);
        setMessage(null);
        void fetch("/api/audits", {
          method: "POST",
          headers: { "content-type": "application/json", "x-hookify-request": "1" },
          body: JSON.stringify({
            brandUrl,
            competitorUrls: competitors.map((item) => item.trim()).filter(Boolean),
          }),
        })
          .then(async (response) => {
            const data = (await response.json()) as { id?: string; message?: string };
            if (!response.ok || !data.id) {
              setMessage(data.message ?? "The audit could not be started.");
              setPending(false);
              return;
            }
            router.push(`/audits/${data.id}`);
          })
          .catch(() => {
            setMessage("The audit could not be started.");
            setPending(false);
          });
      }}
    >
      {live ? null : (
        <div className="banner">
          <p>{setupMessage}</p>
          <a href={sampleHref}>Open the sample audit</a>
        </div>
      )}
      <label>
        Your site
        <input
          type="url"
          name="brandUrl"
          required
          placeholder="https://yourstore.com"
          value={brandUrl}
          onChange={(event) => setBrandUrl(event.target.value)}
          autoComplete="url"
        />
      </label>
      {competitors.map((value, index) => (
        <label key={index}>
          {`Competitor ${index + 1} (optional)`}
          <input
            type="url"
            name={`competitor-${index + 1}`}
            placeholder="https://competitor.com"
            value={value}
            onChange={(event) => {
              const next = [...competitors];
              next[index] = event.target.value;
              setCompetitors(next);
            }}
            autoComplete="off"
          />
        </label>
      ))}
      <p className="disclosure">{disclosure}</p>
      {message ? <p className="error">{message}</p> : null}
      <button type="submit" disabled={!live || pending}>
        {pending ? "Starting" : "Start audit"}
      </button>
    </form>
  );
}
