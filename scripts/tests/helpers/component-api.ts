import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

export interface ApiMember {
  name: string;
  kind: 'input' | 'model' | 'output';
}

export interface ApiClass {
  name: string;
  selector: string;
  file: string;
  members: ApiMember[];
}

/** The binding name of an `input()`, `model()` or `output()` initializer, `null` for anything else. */
function member(property: ts.PropertyDeclaration): ApiMember | null {
  const hidden = ts.ModifierFlags.Private | ts.ModifierFlags.Protected;
  const call = property.initializer;
  if (ts.getCombinedModifierFlags(property) & hidden || !call || !ts.isCallExpression(call))
    return null;
  const required = ts.isPropertyAccessExpression(call.expression);
  const callee = ts.isPropertyAccessExpression(call.expression)
    ? call.expression.expression
    : call.expression;
  const kind = callee.getText();
  if (kind !== 'input' && kind !== 'model' && kind !== 'output') return null;
  // The options are the argument after the default value; `output()` and `.required()` have no default.
  const options = call.arguments[required || kind === 'output' ? 0 : 1];
  const alias = options && /\balias:\s*'([^']+)'/.exec(options.getText())?.[1];
  return { name: alias ?? property.name.getText(), kind };
}

/** The decorated classes below `folder`, with the public bindings they declare or inherit. */
export function apiClasses(folder: string): ApiClass[] {
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
    .map((f) => join(folder, f));
  const declarations = new Map<string, { node: ts.ClassDeclaration; file: string }>();
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    source.forEachChild((node) => {
      if (ts.isClassDeclaration(node) && node.name)
        declarations.set(node.name.text, { node, file });
    });
  }
  const members = (node: ts.ClassDeclaration): ApiMember[] => {
    const base = node.heritageClauses?.find((c) => c.token === ts.SyntaxKind.ExtendsKeyword);
    const parent = base && declarations.get(base.types[0].expression.getText());
    return [
      ...(parent ? members(parent.node) : []),
      ...node.members.filter(ts.isPropertyDeclaration).flatMap((p) => member(p) ?? []),
    ];
  };
  return [...declarations].flatMap(([name, { node, file }]) => {
    const decorator = ts
      .getDecorators(node)
      ?.find((d) => /^@(Component|Directive)\b/.test(d.getText()));
    if (!decorator) return [];
    const selector = /\bselector:\s*(['"`])(.*?)\1/s.exec(decorator.getText())?.[2] ?? '';
    return [{ name, selector, file, members: members(node) }];
  });
}
