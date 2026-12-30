import { createHash } from 'node:crypto';
import { countRecentFromIp, saveEnquiry } from '@/lib/enquiries/store';
import { validateEnquiry } from '@/lib/enquiries/validate';

export const dynamic = 'force-dynamic';

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MIN_FILL_MS = 2000;

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const fields = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  if ((typeof fields.hp === 'string' && fields.hp.length > 0) || !(Number(fields.elapsedMs) >= MIN_FILL_MS)) {
    return Response.json({ ok: true });
  }

  const result = validateEnquiry(body);
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 });

  const ipHash = createHash('sha256').update(clientIp(request)).digest('hex');

  try {
    if ((await countRecentFromIp(ipHash, RATE_WINDOW_MS)) >= RATE_LIMIT) {
      return Response.json({ ok: false, error: 'Too many messages. Please try again in a few minutes.' }, { status: 429 });
    }
    await saveEnquiry(result.value, { source: 'contact', ipHash, userAgent: request.headers.get('user-agent') ?? '' });
    return Response.json({ ok: true });
  } catch (err) {
    console.error('Enquiry save failed:', err);
    return Response.json({ ok: false, error: 'Could not send your message. Please call us instead.' }, { status: 500 });
  }
}
