// helix/one-primary-button: at most one filled primary `hx-button` in one scope (UX style guide). A template, an
// `hx-dialog` and an `ng-template` (also the one of a structural directive) are each a scope of their own. A bound
// `[variant]` or `[severity]` is not read.
import { inputValue, isHxButton, JOB_TABLE } from './hx-button.mjs';

const isFilledPrimary = (node) =>
  isHxButton(node) &&
  inputValue(node, 'variant', 'filled') === 'filled' &&
  inputValue(node, 'severity', 'primary') === 'primary';

/** The blocks of which only one is shown at a time, or `undefined` for every other node. */
const alternatives = (node) => {
  switch (node.type) {
    case 'IfBlock':
      return node.branches;
    case 'SwitchBlock':
      return node.groups;
    case 'ForLoopBlock':
      // the body counts once, whatever the number of items
      return [{ children: node.children }, node.empty];
    case 'DeferredBlock':
      return [{ children: node.children }, node.placeholder, node.loading, node.error];
    default:
      return undefined;
  }
};

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow a second filled primary hx-button in one view or dialog' },
    schema: [],
    messages: {
      second: `A second filled primary \`hx-button\` in this view or dialog: give it the look of its job from ${JOB_TABLE}.`,
    },
  },
  create(context) {
    /** Walks `nodes` of one scope that already has `count` primary buttons and returns the new count. */
    const walk = (nodes, count) => nodes.reduce(visit, count);

    const visit = (count, node) => {
      const blocks = alternatives(node);
      if (blocks) {
        return Math.max(
          count,
          ...blocks.filter(Boolean).map((block) => walk(block.children, count)),
        );
      }
      if (node.type === 'Template' || node.name === 'hx-dialog') {
        walk(node.children, 0);
        return count;
      }
      if (isFilledPrimary(node)) {
        if (count > 0) {
          context.report({
            loc: context.sourceCode.parserServices.convertElementSourceSpanToLoc(context, node),
            messageId: 'second',
          });
        }
        count += 1;
      }
      return walk(node.children ?? [], count);
    };

    return {
      Program(program) {
        walk(program.templateNodes, 0);
      },
    };
  },
};
