import fs from 'node:fs/promises';
import path from 'node:path';
import { getSiteSettings } from '@/lib/site/settings';
import { recolor } from '@/lib/site/theme';

// Header/footer logo, built from the site settings so a name or registration change shows here too.
const EMBLEM = path.join(process.cwd(), 'public', 'kd', 'brand', 'emblem-sm.png');
const PRIMARY = recolor('#007ef2');
const DEEP = recolor('#0d2252');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function GET() {
  const [settings, emblem] = await Promise.all([getSiteSettings(), fs.readFile(EMBLEM)]);
  const name = settings.shortName.toUpperCase();
  // textLength keeps the text inside the box whatever font the browser falls back to.
  const nameLength = Math.min(520, name.length * 50);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 200" width="760" height="200">
  <image href="data:image/png;base64,${emblem.toString('base64')}" x="0" y="0" width="200" height="200"/>
  <text x="222" y="92" textLength="${nameLength}" lengthAdjust="spacingAndGlyphs" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="70" font-weight="800" fill="${PRIMARY}">${esc(name)}</text>
  <text x="224" y="128" textLength="520" lengthAdjust="spacingAndGlyphs" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="23" font-weight="600" fill="${DEEP}">Co-operative (Urban) Thrift &amp; Credit Society Ltd.</text>
  <rect x="222" y="146" width="380" height="40" rx="20" fill="${DEEP}"/>
  <text x="412" y="174" text-anchor="middle" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="22" font-weight="700" fill="#fff">Registration No. ${esc(settings.regNo)}</text>
</svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=300' } });
}
