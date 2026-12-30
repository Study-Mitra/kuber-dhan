import fs from 'node:fs/promises';
import path from 'node:path';
import { recolor } from '@/lib/site/theme';

// middleware.ts rewrites /wp-content/**/*.css here, so the theme's stylesheets are served in the site palette.
const ROOT = path.join(process.cwd(), 'public', 'wp-content');
const cached = new Map<string, string>();

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path.map(decodeURIComponent);
  const file = path.join(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep) || !file.endsWith('.css')) return new Response('Not found', { status: 404 });

  let css = cached.get(file);
  if (css === undefined) {
    try {
      css = recolor(await fs.readFile(file, 'utf8'));
    } catch {
      return new Response('Not found', { status: 404 });
    }
    cached.set(file, css);
  }
  return new Response(css, {
    headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
