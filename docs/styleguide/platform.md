# Platform

Deep dive of the [UX style guide](STYLEGUIDE.md): read it when you show or handle a keyboard shortcut, write CSS for a
desktop app, set its window size, or change a Tauri app that runs on Linux (WebKitGTK) or Windows (WebView2). The
platform switch is that of [Helix App](../HELIX-APP.md) ([ADR 0036](../adr/0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)), key caps are
[`hx-kbd`](../components/kbd.md) ([ADR 0006](../adr/0006-key-cap-component-and-tooltip-shortcut.md)).

## Platform switch

- A Tauri app on `@gravionlabs/helix-app` and `@gravionlabs/helix-tauri` has `providePlatform()` of `@gravionlabs/helix-tauri` in its
  bootstrap providers. It sets `data-platform` to `macos`, `windows`, `linux`, `ios`, `android` or `web`.
- TypeScript branches on the platform with `getHxPlatform()`, CSS with `:root[data-platform='…']`. The app reads no
  `navigator.userAgent` or `navigator.platform` for this.
- The shell is picked as in [HxMobileShell](../HELIX-APP.md#hxmobileshell-and-hxbottombar), never by window width.

## Window size

A Tauri app sets `minWidth` and `minHeight` of its main window to at least `HX_WINDOW_MIN_WIDTH` and
`HX_WINDOW_MIN_HEIGHT`. From that size up no view scrolls horizontally; a wide table or code view scrolls inside its
own region.

The constants (720 and 480 CSS px) are exports of `@gravionlabs/helix-app`; the `tauri.conf.json` snippet is in
[Helix App](../HELIX-APP.md#window-size). `helix-lint tauri` checks both values; see [Tauri config](../LINT.md#tauri-config).

## Ctrl and Cmd

"Apple" below means `data-platform` is `macos` or `ios`, or, without `data-platform` or with `web` (a browser build),
the browser names a Mac, iPhone or iPad.

| Key     | Label in `keys` on Apple | Label elsewhere | `aria-keyshortcuts` |
| ------- | ------------------------ | --------------- | ------------------- |
| Command | `⌘`                      | none            | `Meta`              |
| Control | `⌃`                      | `Ctrl`          | `Control`           |
| Alt     | `⌥`                      | `Alt`           | `Alt`               |
| Shift   | `⇧`                      | `Shift`         | `Shift`             |

- A shortcut is one `hxShortcut('Mod+…')`: its `keys` go to `hx-kbd` or `hxTooltipShortcut`, its `aria` to
  `aria-keyshortcuts`, its `matches` into the key handler; no app tests `metaKey` or `ctrlKey` itself.
- `Mod` is the main modifier of an app shortcut: Command on Apple and Control elsewhere.
- The app sets no `separator` on `hx-kbd`: the default is none on Apple and `+` elsewhere.

```ts
protected readonly searchShortcut = hxShortcut('Mod+K');

protected onKeydown(event: KeyboardEvent): void {
  if (!this.searchShortcut.matches(event)) return;
  event.preventDefault();
  this.search();
}
```

## Shortcut labels

- A tooltip shows a shortcut through `hxTooltipShortcut`, every other place (palette, help, empty state) through
  `hx-kbd`. No shortcut is written into a text, a label or a `title`.
- Only an implemented shortcut is shown: each shown `keys` array has a handler that runs the action on that platform.
- The control that runs the action has `aria-keyshortcuts` with the names of the table.
- A menu item shows its shortcut through [`shortcut` of `HxMenuItem`](../components/menu.md#shortcuts); the app's
  handler uses `hxShortcut(spec).matches` for the same spec.

```html
<button
  hx-button
  iconOnly
  aria-label="Search"
  hx-tooltip="Search"
  [hxTooltipShortcut]="searchShortcut.keys"
  [attr.aria-keyshortcuts]="searchShortcut.aria"
  (click)="search()"
>
  <span class="hx-button-icon pi pi-search" aria-hidden="true"></span>
</button>
```

## WebKitGTK and WebView2

A Tauri app renders in WebKitGTK on Linux, in WebView2 on Windows and in WKWebView on macOS. A change of app CSS or of
a shortcut can look right in one and wrong in another.

### Font rendering

- `--h-font-family-sans` of `tokens.css` names Inter first. An app with the `web.css` of `helix-app` loads the font
  file (`@fontsource-variable/inter`); without it each system draws another fallback font.
- Font smoothing is set by the `web-globals.css` of `helix-app`; app CSS sets no `-webkit-font-smoothing` and no
  `text-rendering`. `-webkit-font-smoothing` changes nothing on Linux and Windows.

### Scrollbars and native controls

- `tokens.css` sets `color-scheme` for light and dark, so the native controls the web view draws follow the theme. App
  CSS sets no `color-scheme`.
- A desktop app gets its scrollbars from `@gravionlabs/helix-app/workbench.css`; app CSS sets no `scrollbar-*`
  property and no `::-webkit-scrollbar` rule; a different look overrides the
  [`--h-scrollbar-*` tokens](../THEMING.md#scrollbars).

Without that stylesheet, whether a scrollbar takes layout space differs between the web views and the system settings.

### Focus

Helix controls draw their own ring, and the rules for an element of the app that takes focus are in
[Focus](color.md#focus). They hold on every web view.

### Backdrop blur

- App CSS sets no `backdrop-filter`. The blur of an overlay is that of its component token (`--h-toast-blur`,
  `--h-image-toolbar-blur`).
- Older WebKit versions read only `-webkit-backdrop-filter`, so a blur may not show on Linux. Text on an overridden
  `--h-toast-*` background keeps at least 4.5:1 without the blur.

## Known quirks

Found in the Helix apps. They are notes, not rules.

| Web view  | Quirk                                                                                                                                                 | Found in          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| all       | A release build renders without component and grid styles unless the [content security policy](../HELIX-APP.md#tauri-content-security-policy) is set. | helix-app         |
| all       | `tauri dev` applies no policy while `devCsp` is `null`, so a policy problem shows only in an installed build.                                         | helix-app, gantry |
| all       | The Enter that ends an IME composition has `isComposing` or `keyCode` 229; a key handler that tests neither saves too early.                          | poimen            |
| all       | The drag-and-drop events of Tauri give the position in physical pixels, not in CSS pixels.                                                            | poimen            |
| WebKit    | Events do not reach a sandboxed `iframe` without `allow-scripts` ([WebKit bug 218086](https://bugs.webkit.org/show_bug.cgi?id=218086)).               | nixe              |
| WebKitGTK | Printing ignores the CSS `@page` size and margin; the GTK page setup sets them.                                                                       | nixe              |
| WebKitGTK | The headless PDF export job in CI (`xvfb-run`) runs with `WEBKIT_DISABLE_DMABUF_RENDERER=1`.                                                          | nixe              |
| WebView2  | Printing lays out the CSS `@page` size on the paper of the print settings.                                                                            | nixe              |
| WebView2  | A Mermaid flowchart exported from the command line was laid out far too wide on a CI runner.                                                          | nixe              |
| WKWebView | The native menu owns the Command shortcuts; a key handler of the page that also takes them runs the action twice.                                     | poimen            |
