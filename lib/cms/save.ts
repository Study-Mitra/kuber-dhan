import type { Region } from '@/lib/cms/annotate';
import { recordRevision } from '@/lib/cms/revisions';
import { getPageOverride, saveChromeRegion, savePageFields, saveSettings, type Seo } from '@/lib/cms/store';
import { getBasePage, getChrome, getPage, seoOf } from '@/lib/content';
import { getSiteSettings } from '@/lib/site/settings';

/** Every content save goes through here so the value it replaces is kept for History. */

export async function regionHtml(slug: string, region: Region): Promise<string | null> {
  if (region === 'main') return (await getPage(slug))?.main ?? null;
  return (await getChrome())[region];
}

export async function saveRegionHtml(slug: string, region: Region, next: string, email: string): Promise<void> {
  const previous = await regionHtml(slug, region);
  if (region === 'main') {
    await recordRevision({ kind: 'page', key: slug, field: 'main' }, previous, next, email);
    await savePageFields(slug, { main: next }, email);
  } else {
    await recordRevision({ kind: 'chrome', key: region, field: 'html' }, previous, next, email);
    await saveChromeRegion(region, next, email);
  }
}

export async function savePageSeo(slug: string, seo: Seo, email: string): Promise<void> {
  const previous = (await getPageOverride(slug))?.seo ?? seoOf(getBasePage(slug)!.head);
  await recordRevision({ kind: 'page', key: slug, field: 'seo' }, previous, seo, email);
  await savePageFields(slug, { seo }, email);
}

export async function saveSiteValues(values: Record<string, string>, email: string): Promise<void> {
  await recordRevision({ kind: 'settings', key: 'settings', field: 'values' }, await getSiteSettings(), values, email);
  await saveSettings(values, email);
}
