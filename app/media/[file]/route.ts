import { readMedia } from '@/lib/cms/store';

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const media = await readMedia(file.split('.')[0]);
  if (!media) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(media.data), {
    headers: {
      'content-type': media.contentType,
      // Each upload gets a new id, so a URL's bytes never change.
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
