import { type TestElement } from '@angular/cdk/testing';

/** The accessible name of a button as the button harnesses read it: its `aria-label`, else its trimmed text. */
export async function accessibleName(element: TestElement): Promise<string> {
  const ariaLabel = await element.getAttribute('aria-label');
  return (ariaLabel ?? (await element.text())).trim();
}
