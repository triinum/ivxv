import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Eelvaates kasutatakse näidiskirju. Gmaili sünk on saadaval täielikus inbox-teenuses.",
    },
    { status: 501 },
  );
}
