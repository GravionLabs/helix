// helix/button-look: the static `variant` and `severity` of an `hx-button` have to be a look of the button hierarchy
// of the UX style guide. A bound `[variant]` or `[severity]` is not read.
import { inputValue, isHxButton, JOB_TABLE } from './hx-button.mjs';

/** The severities that rank an action. */
const ACTION_SEVERITIES = ['primary', 'secondary', 'danger'];

/** The variants that never have the primary color. */
const QUIET_VARIANTS = ['text', 'outlined'];

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow an hx-button with the look of another job' },
    schema: [],
    messages: {
      severity: `\`severity="{{severity}}"\` ranks no action: use \`primary\`, \`secondary\` or \`danger\`, as ${JOB_TABLE} says.`,
      primary: `A primary \`variant="{{variant}}"\` button is no job: set \`severity="secondary"\` or \`"danger"\`, as ${JOB_TABLE} says.`,
    },
  },
  create(context) {
    return {
      Element(node) {
        if (!isHxButton(node)) return;
        const variant = inputValue(node, 'variant', 'filled');
        const severity = inputValue(node, 'severity', 'primary');
        if (severity === undefined) return;
        const report = (messageId, data) =>
          context.report({
            loc: context.sourceCode.parserServices.convertElementSourceSpanToLoc(context, node),
            messageId,
            data,
          });
        if (!ACTION_SEVERITIES.includes(severity)) report('severity', { severity });
        else if (severity === 'primary' && QUIET_VARIANTS.includes(variant)) {
          report('primary', { variant });
        }
      },
    };
  },
};
