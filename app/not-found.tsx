import Link from "next/link";

export default function NotFound() {
  return (
    <main className="stack pagehead">
      <h1>That audit is not here.</h1>
      <p>
        <Link href="/">Back to your audits</Link>
      </p>
    </main>
  );
}
