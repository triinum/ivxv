import Link from "next/link";

export default function NotFound() {
  return (
    <div className="ff-shell ff-rise flex min-h-full max-w-xl flex-col gap-4 py-24">
      <div className="ff-panel space-y-3 p-6">
        <h1 className="font-display text-2xl font-semibold">Objekti ei leitud</h1>
        <p className="text-muted-foreground">Seda kuulutust postkastis ei ole.</p>
        <Link
          href="/"
          className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Tagasi esilehele
        </Link>
      </div>
    </div>
  );
}
