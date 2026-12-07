import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(__dirname, '../../..');
const lib = join(root, 'projects/ui/src/lib');
const page = readFileSync(join(root, 'docs/ACCESSIBILITY.md'), 'utf8');

/** Inputs whose name says "text for a person"; `optionLabel` names a property of an option instead. */
const TEXT_INPUT =
  /^(?!optionLabel$)(label|placeholder|\w+(Label|Message|Template|Placeholder|Title))$/;

/** `selector input default` of every public input of helix-ui with a non-empty string default. */
function textInputs(): string[] {
  return readdirSync(lib, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .filter((file) => !file.startsWith('internal'))
    .flatMap((file) => readFileSync(join(lib, file), 'utf8').split(/^@(?=Component|Directive)/m))
    .flatMap((block) => {
      const selector = /selector:\s*'([^',]+)/.exec(block)?.[1];
      // The frame of the dialog is not exported; `hx-dialog` passes its `closeLabel` on.
      if (!selector || selector === 'hx-dialog-frame') return [];
      return [...block.matchAll(/readonly (\w+) = input(?:<string>)?\(\s*'([^']+)'/g)]
        .filter(([, name]) => TEXT_INPUT.test(name))
        .map(([, name, value]) => `${selector} ${name} ${value}`);
    })
    .sort();
}

/** The rows of the table of label inputs: | `selector` | `input` | `default` | */
function listedInputs(): string[] {
  const section = page.split('\n## Label inputs\n')[1].split('\n## ')[0];
  return [...section.matchAll(/^\| `([^`]+)`\s+\| `([^`]+)`\s+\| `([^`]+)`\s+\|$/gm)]
    .map(([, selector, name, value]) => `${selector} ${name} ${value}`)
    .sort();
}

describe('docs/ACCESSIBILITY.md', () => {
  it('lists every input of helix-ui with an English default, and no other', () => {
    expect(textInputs().length).toBeGreaterThan(100);
    expect(listedInputs()).toEqual(textInputs());
  });

  it('is linked from the UX style guide', () => {
    expect(readFileSync(join(root, 'docs/styleguide/STYLEGUIDE.md'), 'utf8')).toContain(
      '](../ACCESSIBILITY.md)',
    );
  });
});
