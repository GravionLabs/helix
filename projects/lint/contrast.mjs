/**
 * The controls of the page it runs in that are not seen well: their border, or their background when they
 * have no border, has less than 3:1 against the surface behind it (WCAG 2.2, 1.4.11).
 *
 * The function runs in the page: `page.evaluate(measureControlContrast)` of Playwright, or its text sent by
 * another tool (`(${measureControlContrast})()`). So it uses nothing of this module, and everything it needs
 * is inside its body.
 *
 * @returns {import('./contrast.d.mts').ControlContrast}
 */
export function measureControlContrast() {
  const MINIMUM = 3;
  const CONTROLS =
    'button, input:not([type="hidden"]), select, textarea, a[href], [contenteditable="true"], ' +
    '[role="button"], [role="checkbox"], [role="radio"], [role="switch"], [role="combobox"], ' +
    '[role="listbox"], [role="textbox"], [role="searchbox"], [role="spinbutton"], [role="slider"]';
  // rows of a menu, a list or a tab bar: they are told apart by their place, not by a boundary
  const ITEMS =
    /^(menuitem|menuitemcheckbox|menuitemradio|option|tab|treeitem|row|gridcell)$/;
  // links and buttons are text where they have no border and no background
  const TEXT_LIKE =
    'a[href]:not([role]), button:not([role]), a[role="button"], [role="button"], input[type="button"]';
  // a field is often drawn by a box around a borderless input
  const FIELDS =
    'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], ' +
    '[type="range"], [type="file"], [type="image"]), textarea, [role="combobox"], [role="textbox"], ' +
    '[role="searchbox"], [role="spinbutton"], [role="listbox"]';
  // how much higher than the field its box may be: paddings and borders, not a card around it
  const BOX_EXTRA = 20;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pixel = canvas.getContext("2d", { willReadFrequently: true });
  if (!pixel) throw new Error("measureControlContrast needs a 2d canvas");

  const rgb = ([r, g, b]) => `rgb(${r}, ${g}, ${b})`;

  /** `color`, in any CSS syntax, painted by the browser over the opaque color `under`. */
  const over = (under, color) => {
    pixel.fillStyle = rgb(under);
    pixel.fillRect(0, 0, 1, 1);
    pixel.fillStyle = color;
    pixel.fillRect(0, 0, 1, 1);
    return Array.from(pixel.getImageData(0, 0, 1, 1).data).slice(0, 3);
  };

  const WHITE = [255, 255, 255];
  const BLACK = [0, 0, 0];
  const same = (a, b) => a.every((channel, i) => channel === b[i]);
  const paints = (color) =>
    !same(over(WHITE, color), WHITE) || !same(over(BLACK, color), BLACK);
  const covers = (color) => same(over(WHITE, color), over(BLACK, color));

  const parentOf = (element) =>
    element.parentElement ?? element.getRootNode().host ?? null;

  /** The color of a stack of layers, outermost first; the opacity of a layer covers all above it. */
  const compose = (layers, under = WHITE, index = 0) => {
    if (index === layers.length) return under;
    const { colors, opacity } = layers[index];
    const painted = compose(layers, colors.reduce(over, under), index + 1);
    return painted.map((channel, i) =>
      Math.round(under[i] + (channel - under[i]) * opacity),
    );
  };

  const layer = (element, ...colors) => ({
    colors,
    opacity: Number(getComputedStyle(element).opacity || 1),
  });

  /** The layers behind `element`, or the reason why they cannot be measured. */
  const surfaceOf = (element) => {
    const layers = [];
    let hidden = false;
    for (let node = parentOf(element); node; node = parentOf(node)) {
      const style = getComputedStyle(node);
      const picture = style.backgroundImage && style.backgroundImage !== "none";
      if (picture && !hidden)
        return { reason: "a background picture or gradient lies behind it" };
      if (covers(style.backgroundColor)) hidden = true;
      layers.unshift(layer(node, style.backgroundColor));
    }
    return { layers };
  };

  const luminance = (color) => {
    const [r, g, b] = color.map((channel) => {
      const s = channel / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const ratioOf = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };

  /** The colors of the sides of the border that are painted. */
  const borderOf = (style) => [
    ...new Set(
      ["Top", "Right", "Bottom", "Left"]
        .filter(
          (side) =>
            parseFloat(style[`border${side}Width`]) > 0 &&
            !["", "none", "hidden"].includes(style[`border${side}Style`]) &&
            paints(style[`border${side}Color`]),
        )
        .map((side) => style[`border${side}Color`]),
    ),
  ];

  const hasPicture = (style) =>
    !!style.backgroundImage && style.backgroundImage !== "none";

  /** Whether `element` draws a boundary of its own. */
  const isDrawn = (element) => {
    const style = getComputedStyle(element);
    return (
      borderOf(style).length > 0 ||
      hasPicture(style) ||
      paints(style.backgroundColor)
    );
  };

  const boxOf = (control) => {
    if (isDrawn(control) || !control.matches(FIELDS)) return control;
    const height = control.getBoundingClientRect().height;
    for (let node = parentOf(control); node; node = parentOf(node)) {
      if (node.getBoundingClientRect().height > height + BOX_EXTRA) break;
      // a popup is a panel, not the box of the field in it
      if (["absolute", "fixed"].includes(getComputedStyle(node).position))
        break;
      if (isDrawn(node)) return node;
    }
    return control;
  };

  const isVisible = (element) => {
    if (
      element.checkVisibility?.({
        checkOpacity: true,
        checkVisibilityCSS: true,
      }) === false
    ) {
      return false;
    }
    const box = element.getBoundingClientRect();
    // 1px is the size of content that is only read out, and a negative end lies before the page
    return (
      box.width > 1 &&
      box.height > 1 &&
      box.right + scrollX > 0 &&
      box.bottom + scrollY > 0
    );
  };

  const isDisabled = (element) =>
    element.matches(":disabled") ||
    !!element.closest('[aria-disabled="true"], [inert]');

  const step = (element) => {
    const name = element.localName;
    const classes = [...element.classList]
      .filter((c) => /^[a-z][\w-]*$/i.test(c) && !/^ng-/.test(c))
      .slice(0, 3)
      .map((c) => `.${c}`)
      .join("");
    const twins = [...(element.parentElement?.children ?? [])].filter(
      (e) => e.localName === name,
    );
    const nth =
      twins.length > 1 ? `:nth-of-type(${twins.indexOf(element) + 1})` : "";
    return `${name}${classes}${nth}`;
  };

  /** A selector of `element`: its id, or its path from the next ancestor with an id. */
  const selectorOf = (element) => {
    const path = [];
    for (
      let node = element;
      node && node !== document.documentElement;
      node = parentOf(node)
    ) {
      if (node.id) {
        path.unshift(`#${CSS.escape(node.id)}`);
        break;
      }
      path.unshift(step(node));
    }
    return path.join(" > ");
  };

  /** The painted boundary of `box` against its surface, or the reason why there is none to compare. */
  const measure = (box) => {
    const style = getComputedStyle(box);
    const border = borderOf(style);
    const filled = paints(style.backgroundColor);
    if (hasPicture(style) && !border.length)
      return { reason: "its background is a picture or gradient" };
    if (style.borderImageSource && style.borderImageSource !== "none") {
      return { reason: "its border is a picture" };
    }
    if (!border.length && !filled) return null;

    const surface = surfaceOf(box);
    if (!surface.layers) return surface;
    const behind = compose(surface.layers);
    // the background of a box also lies under its border
    const painted = (border.length ? border : [null]).map((color) =>
      compose([
        ...surface.layers,
        layer(box, style.backgroundColor, ...(color ? [color] : [])),
      ]),
    );
    // a control with one side that is seen, such as an underline, is seen
    const [best] = painted
      .map((color) => ({ color, ratio: ratioOf(color, behind) }))
      .sort((a, b) => b.ratio - a.ratio);
    return {
      color: rgb(best.color),
      surface: rgb(behind),
      ratio: best.ratio,
      textLike: !border.length && same(best.color, behind),
    };
  };

  const failed = [];
  const notMeasured = [];
  const seen = new Set();
  for (const control of document.querySelectorAll(CONTROLS)) {
    if (ITEMS.test(control.getAttribute("role") ?? "")) continue;
    if (isDisabled(control) || !isVisible(control)) continue;
    // the thumb and the track of a range are pseudo-elements, whose styles a script cannot read
    if (control.matches('input[type="range"]')) {
      notMeasured.push({
        selector: selectorOf(control),
        reason: "a range is drawn in pseudo-elements",
      });
      continue;
    }
    const box = boxOf(control);
    if (seen.has(box)) continue;
    seen.add(box);
    const result = measure(box);
    if (!result) continue;
    // without a border, a background in the color of the surface draws nothing: that is a text button
    if (result.textLike && control.matches(TEXT_LIKE)) continue;
    if (result.reason)
      notMeasured.push({ selector: selectorOf(box), reason: result.reason });
    else if (result.ratio < MINIMUM) {
      failed.push({
        selector: selectorOf(box),
        color: result.color,
        surface: result.surface,
        ratio: Math.floor(result.ratio * 100) / 100,
      });
    }
  }
  return { failed, notMeasured };
}
