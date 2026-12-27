// helix/form-directive (UX style guide, forms.md): a `<form>` with `hx-field`s is a `<form hxForm>`, so their errors show
// after the first submit. Only the `hx-field`s of the same template are seen, not those inside a child component.

/** Angular matches the directive against static attributes and property bindings. */
const hasHxForm = (node) =>
  [...node.attributes, ...node.inputs].some(({ name }) => name === 'hxForm');

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow a form with hx-field and without hxForm in Angular templates' },
    schema: [],
    messages: {
      missing:
        'A `<form>` with an `hx-field` needs `hxForm`: add it, so the errors show after the first submit.',
    },
  },
  create(context) {
    const reported = new Set();
    return {
      Element(node) {
        if (node.name !== 'hx-field') return;
        // a structural directive on the form adds a `Template` node of the same name above it
        const form = context.sourceCode
          .getAncestors(node)
          .findLast((ancestor) => ancestor.type === 'Element' && ancestor.name === 'form');
        if (!form || reported.has(form) || hasHxForm(form)) return;
        reported.add(form);
        context.report({
          loc: context.sourceCode.parserServices.convertElementSourceSpanToLoc(context, form),
          messageId: 'missing',
        });
      },
    };
  },
};
