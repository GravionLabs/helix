/**
 * Keeps a frame in the light or dark mode of the page around it, which says so as `data-theme` on its
 * `<html>` (the documentation site does). Does nothing without such a page: not framed, or a page of another
 * origin. Returns what stops following.
 */
export function followPageTheme(view: Window, setDark: (dark: boolean) => void): () => void {
  let root: Element;
  try {
    if (view.parent === view) return () => undefined;
    root = view.parent.document.documentElement;
  } catch {
    return () => undefined; // another origin: its document cannot be read
  }
  const apply = () => {
    const theme = root.getAttribute('data-theme');
    if (theme === 'light' || theme === 'dark') setDark(theme === 'dark');
  };
  apply();
  const observer = new MutationObserver(apply);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  // the observed page outlives the frame
  view.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  return () => observer.disconnect();
}
