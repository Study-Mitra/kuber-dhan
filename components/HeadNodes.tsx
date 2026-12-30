import { createElement } from 'react';
import { toProps, type HeadNode } from '@/lib/content';
import type { SiteRenderer } from '@/lib/site/render';

/** The live page's <head> children, in original order, so the CSS cascade and script order match. */
export default function HeadNodes({ nodes, render }: { nodes: HeadNode[]; render: SiteRenderer }) {
  return (
    <>
      {nodes.map((node, i) => {
        const attrs = Object.fromEntries(Object.entries(node.attrs).map(([k, v]) => [k, render.text(v)]));
        const props: Record<string, unknown> = { key: i, ...toProps(attrs) };
        if (node.tag === 'title') return createElement('title', props, render.text(node.html ?? ''));
        if (node.html !== null) props.dangerouslySetInnerHTML = { __html: render.html(node.html) };
        return createElement(node.tag, props);
      })}
    </>
  );
}
