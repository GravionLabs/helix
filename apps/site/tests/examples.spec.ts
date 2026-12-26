import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { addExamples, EXAMPLES_DIR } from '../src/lib/examples.ts';
import type { MarkdownNode } from '../src/lib/markdown.ts';
import { remarkDocs } from '../src/lib/remark-docs.ts';

const repo = resolve(__dirname, '../../..');
const folder = join(repo, EXAMPLES_DIR, 'button/basic');
const read = (file: string) => readFileSync(join(folder, file), 'utf8').trimEnd();

const marker = (name: string): MarkdownNode => ({
  type: 'html',
  value: `<!-- example: ${name} -->`,
});
const paragraph: MarkdownNode = { type: 'paragraph', children: [{ type: 'text', value: 'Text' }] };

describe('the example marker', () => {
  it('becomes a lazy, named frame followed by the files of the example', () => {
    const tree: MarkdownNode = {
      type: 'root',
      children: [paragraph, marker('button/basic'), paragraph],
    };

    remarkDocs({ repoRoot: repo, base: '/helix/' })(tree, {
      path: join(repo, 'docs/index.md'),
    });

    const [before, frame, ...rest] = tree.children!;
    expect(before).toEqual(paragraph);
    expect(frame.value).toBe(
      '<iframe class="example-frame" src="/helix/demo/embed/?example=button/basic" title="Live example: button/basic" loading="lazy"></iframe>',
    );
    expect(rest).toEqual([
      ...['ts', 'html', 'scss'].flatMap((lang) => [
        { type: 'paragraph', children: [{ type: 'inlineCode', value: `button-basic.${lang}` }] },
        { type: 'code', lang, value: read(`button-basic.${lang}`) },
      ]),
      paragraph,
    ]);
  });

  it.each(['button/nope', 'button', '../examples/button/basic', ''])(
    'fails for "%s", which names no example',
    (name) => {
      const tree: MarkdownNode = { type: 'root', children: [marker(name)] };

      expect(() => addExamples(tree, 'components/button.md', repo, '/')).toThrow(
        `docs/components/button.md: there is no example "${name}"`,
      );
    },
  );

  it('leaves every other comment alone', () => {
    const comment: MarkdownNode = { type: 'html', value: '<!-- an example: of a comment -->' };
    const tree: MarkdownNode = { type: 'root', children: [comment, paragraph] };

    addExamples(tree, 'index.md', repo, '/');

    expect(tree.children).toEqual([comment, paragraph]);
  });

  it('stands on the button page, and the Markdown holds no copy of the code', () => {
    const button = readFileSync(join(repo, 'docs/components/button.md'), 'utf8');

    expect(button).toMatch(/^<!-- example: button\/basic -->$/m);
    expect(button).not.toContain('export class ButtonBasic');
  });
});

describe('the examples of the demo', () => {
  it('are registered for the embed route, each under the name of its folder', () => {
    const registry = readFileSync(join(repo, EXAMPLES_DIR, '../examples.ts'), 'utf8');
    const registered = [...registry.matchAll(/^ {2}'([^']+)':/gm)].map((match) => match[1]);
    const folders = readdirSync(join(repo, EXAMPLES_DIR), { recursive: true, encoding: 'utf8' })
      .map((path) => path.replaceAll('\\', '/'))
      .filter((path) => path.split('/').length === 2 && existsSync(join(repo, EXAMPLES_DIR, path)));

    expect(folders.length).toBeGreaterThan(0);
    expect(registered.sort()).toEqual(folders.sort());
  });
});
