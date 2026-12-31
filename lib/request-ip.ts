// x-forwarded-for is client-controlled, so trust the platform headers first and the right-most (proxy-appended) hop last.
export function clientIp(headers: Pick<Headers, 'get'>): string {
  const vercel = headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
  if (vercel) return vercel;
  const real = headers.get('x-real-ip')?.trim();
  if (real) return real;
  const hops = headers.get('x-forwarded-for')?.split(',');
  return hops?.[hops.length - 1].trim() || 'unknown';
}
