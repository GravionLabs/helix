// What the template rules read of an `hx-button` (the `HxButton` directive of helix-ui).

/** Where the guide says which job takes which look. */
export const JOB_TABLE = 'the job table of the UX style guide (components.md, "Button hierarchy")';

/** Angular matches the directive against static attributes and property bindings of a `button` or an `a`. */
export const isHxButton = (node) =>
  (node.name === 'button' || node.name === 'a') &&
  [...node.attributes, ...node.inputs].some(({ name }) => name === 'hx-button');

/** The static value of the input `name`, `fallback` without one; `undefined` when it is bound. */
export const inputValue = (node, name, fallback) => {
  if (node.inputs.some((input) => input.name === name)) return undefined;
  return node.attributes.find((attribute) => attribute.name === name)?.value ?? fallback;
};
