import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col gap-4 px-5 py-24">
      <h1 className="text-2xl font-semibold">Objekti ei leitud</h1>
      <p className="text-muted-foreground">Seda kuulutust postkastis ei ole.</p>
      <Link href="/" className="underline underline-offset-4">
        Tagasi esilehele
      </Link>
    </div>
  );
}
