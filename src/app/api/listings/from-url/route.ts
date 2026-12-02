import { NextResponse } from 'next/server';
import { z } from 'zod';
import { importFromKvEe } from '@/modules/listings/kvEe';

const bodySchema = z.object({
  url: z.string().min(8),
  html: z.string().optional(),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: 'Vigane JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Vajalik on kv.ee URL', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await importFromKvEe(parsed.data.url, parsed.data.html);
    if (result.status === 'needs_html') {
      return NextResponse.json(result, { status: 409 });
    }
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Import ebaõnnestus';
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
