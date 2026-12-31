/** What a note may contain; everything else is dropped, so nothing can run, submit, embed or style the app. */
const ALLOWED_TAGS = (
  'h1 h2 h3 h4 h5 h6 p div span br hr blockquote ul ol li dl dt dd details summary pre code kbd samp ' +
  'a img em strong b i u s del ins mark small sub sup table caption thead tbody tfoot tr th td'
).split(' ');
const ALLOWED_ATTR =
  'href title src alt width height align start open colspan rowspan dir lang'.split(' ');

/**
 * Loads `marked` and DOMPurify and returns the function from Markdown to sanitized HTML. They are loaded on the first
 * use, so an app that never opens the notes does not load them.
 */
export async function loadReleaseNotesRenderer(): Promise<(markdown: string) => string> {
  const [{ Marked }, { default: DOMPurify }] = await Promise.all([
    import('marked'),
    import('dompurify'),
  ]);
  // an instance of its own: the app may have configured the shared one
  const marked = new Marked({ gfm: true, async: false });
  return (markdown) =>
    DOMPurify.sanitize(marked.parse(markdown) as string, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
    });
}
