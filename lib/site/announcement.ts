import * as cheerio from 'cheerio';

/** Drops the top announcement bar (the FireBox popup with id 9051) from the page tail. */
export function withoutAnnouncement(tail: string): string {
  const $ = cheerio.load(tail, null, false);
  $('.fb-9051').remove();
  return $.html();
}
