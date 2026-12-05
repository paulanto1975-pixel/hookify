"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RerunButton({ auditId }: { auditId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="stack">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setMessage(null);
          void fetch(`/api/audits/${auditId}/runs`, {
            method: "POST",
            headers: { "x-hookify-request": "1" },
          })
            .then(async (response) => {
              const data = (await response.json()) as { message?: string };
              if (!response.ok) {
                setMessage(data.message ?? "Could not start a new run.");
                setPending(false);
                return;
              }
              router.refresh();
            })
            .catch(() => {
              setMessage("Could not start a new run.");
              setPending(false);
            });
        }}
      >
        {pending ? "Starting" : "Run again"}
      </button>
      {message ? <p className="error">{message}</p> : null}
    </div>
  );
}
