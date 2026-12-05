"use client";

import { useState } from "react";

export function HookLine({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <li className="hook">
      <p>{text}</p>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(text).then(
            () => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1200);
            },
            () => setCopied(false),
          );
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </li>
  );
}
