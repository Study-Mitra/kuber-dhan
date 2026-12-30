// display: contents keeps the required wrapper out of layout; inline scripts run because the browser parses them from the server HTML.
export default function RawHtml({ html }: { html: string }) {
  if (!html) return null;
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}
