/**
 * Live examples on the pages of the site. A line `<!-- example: button/basic -->` (invisible on GitHub)
 * becomes a frame that runs the example in the demo (its `embed/` route), followed by the files of the
 * example as code blocks. The code is read from those files when the site is built. A height in `rem`
 * behind the name (`<!-- example: select/basic 17rem -->`) is the height of the frame, for an example that
 * opens an overlay: the frame cuts off what reaches beyond it.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import type { MarkdownNode } from './markdown.ts';

/** The folder of the examples in the demo, relative to the top folder of the repository. */
export const EXAMPLES_DIR = 'apps/helix-demo/src/app/embed/examples';

const MARKER = /^<!--\s*example:([\s\S]*?)-->$/;
/** `<component>/<example>`: nothing that leads out of the folder of the examples. */
const NAME = /^[a-z0-9-]+\/[a-z0-9-]+$/;
const HEIGHT = /^\d+(\.\d+)?rem$/;
/** The files that are shown, in this order. */
const SHOWN = ['.ts', '.html', '.scss'];

/** The files of an example, or null when there is no example of that name. */
function filesOf(repoRoot: string, name: string): { file: string; code: string }[] | null {
  const folder = resolve(repoRoot, EXAMPLES_DIR, name);
  if (!NAME.test(name) || !existsSync(folder)) return null;
  const files = readdirSync(folder)
    .filter((file) => SHOWN.includes(extname(file)) && !file.endsWith('.spec.ts'))
    .sort((a, b) => SHOWN.indexOf(extname(a)) - SHOWN.indexOf(extname(b)) || a.localeCompare(b));
  if (!files.some((file) => file.endsWith('.ts'))) return null;
  return files.map((file) => ({ file, code: readFileSync(join(folder, file), 'utf8') }));
}

/** The frame and the code blocks that stand for one marker. */
function exampleBlocks(
  name: string,
  files: { file: string; code: string }[],
  base: string,
  height?: string,
) {
  const src = `${base.replace(/\/$/, '')}/demo/embed/?example=${name}`;
  const style = height ? ` style="height: ${height}"` : '';
  const frame: MarkdownNode = {
    type: 'html',
    value: `<iframe class="example-frame" src="${src}" title="Live example: ${name}" loading="lazy"${style}></iframe>`,
  };
  const code = files.flatMap(({ file, code }): MarkdownNode[] => [
    // The name stands above its block: the site shows no title of a code block.
    { type: 'paragraph', children: [{ type: 'inlineCode', value: file }] },
    { type: 'code', lang: extname(file).slice(1), value: code.trimEnd() },
  ]);
  return [frame, ...code];
}

/** Replaces every marker of `tree`; a marker that names no example throws, so that the build fails. */
export function addExamples(
  tree: MarkdownNode,
  page: string,
  repoRoot: string,
  base: string,
): void {
  const nodes = tree.children;
  if (!nodes) return;
  // Backwards, so that an insert does not move the positions still to visit.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    const marker = node.type === 'html' && MARKER.exec(node.value?.trim() ?? '');
    if (!marker) {
      // An HTML node inside a paragraph is not a line of its own.
      if (node.type !== 'paragraph') addExamples(node, page, repoRoot, base);
      continue;
    }
    const [name, height, ...rest] = marker[1].trim().split(/\s+/);
    if (rest.length > 0 || (height !== undefined && !HEIGHT.test(height))) {
      throw new Error(`docs/${page}: "${marker[1].trim()}" is not "<example> [<height>rem]".`);
    }
    const files = filesOf(repoRoot, name);
    if (!files) {
      throw new Error(`docs/${page}: there is no example "${name}" in ${EXAMPLES_DIR}.`);
    }
    nodes.splice(i, 1, ...exampleBlocks(name, files, base, height));
  }
}
