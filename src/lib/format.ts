export function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function statusLabel(status: string, sample: boolean): string {
  if (sample && status === "ready") return "Sample";
  if (status === "reading") return "Reading";
  if (status === "researching") return "Searching";
  if (status === "synthesizing") return "Writing";
  if (status === "ready") return "Ready";
  if (status === "failed") return "Failed";
  return status;
}

export function useOnLabel(value: string): string {
  if (value === "hero") return "Landing hero";
  if (value === "ad") return "Ad";
  if (value === "email subject") return "Email subject";
  if (value === "product page") return "Product page";
  return value;
}

export function kindLabel(kind: string): string {
  if (kind === "site") return "Your site";
  if (kind === "competitor") return "Competitor";
  if (kind === "web") return "Web";
  return kind;
}
