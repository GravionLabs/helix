// GitHub alerts (`> [!TIP]`, the syntax GitHub and VitePress both render) as Starlight asides. Starlight's own
// remark-asides runs before a site's remark plugins and `data.hName` on the quote is dropped, so the aside is
// emitted as raw HTML around the content: Starlight's classes, so the same CSS styles it.
// Astro 7 renders Markdown with Sätteri by default; remark plugins need the unified processor:
//   markdown: { processor: unified({ remarkPlugins: [remarkGithubAlerts] }) }

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/;

/** The Starlight aside kind of each GitHub alert. */
export const ASIDE = {
  NOTE: 'note',
  TIP: 'tip',
  IMPORTANT: 'note',
  WARNING: 'caution',
  CAUTION: 'danger',
};

/** Replaces each alert blockquote among the children of `parent`, then walks into the other children. */
function transform(parent) {
  if (!Array.isArray(parent.children)) return;
  for (let i = 0; i < parent.children.length; i++) {
    const node = parent.children[i];
    if (node.type === 'blockquote') {
      const text = node.children[0]?.type === 'paragraph' ? node.children[0].children[0] : undefined;
      const found = text?.type === 'text' ? ALERT.exec(text.value) : null;
      if (found) {
        text.value = text.value.slice(found[0].length).replace(/^\n/, '');
        if (text.value === '') node.children[0].children.shift();
        const kind = ASIDE[found[1]];
        const replacement = [
          {
            type: 'html',
            value: `<aside class="starlight-aside starlight-aside--${kind}" aria-label="${found[1]}"><p class="starlight-aside__title">${found[1]}</p><div class="starlight-aside__content">`,
          },
          ...node.children,
          { type: 'html', value: '</div></aside>' },
        ];
        parent.children.splice(i, 1, ...replacement);
        for (const child of node.children) transform(child);
        i += replacement.length - 1;
        continue;
      }
    }
    transform(node);
  }
}

/** The remark plugin. */
export function remarkGithubAlerts() {
  return (tree) => transform(tree);
}

export default remarkGithubAlerts;
