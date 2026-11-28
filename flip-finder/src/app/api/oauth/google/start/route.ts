import { NextResponse } from "next/server";

/** Gmail OAuth disabled — use email forward instead (no mailbox permissions). */
export async function GET() {
  const base = (
    process.env.WEB_APP_URL ||
    process.env.NEXT_PUBLIC_WEB_APP_URL ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
  return NextResponse.redirect(
    `${base}/postkast?gmail=error&reason=${encodeURIComponent(
      "Gmaili ühendus pole vajalik. Suuna alertid postkasti aadressile.",
    )}`,
  );
}
