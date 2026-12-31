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
  // elements that show a picture of their own, beside those of SVG
  const REPLACED =
    'img, video, canvas, iframe, object, embed, input[type="image"]';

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

  // what is painted above the page, and without the opacity of its ancestors
  const ABOVE_PAGE = ":is(:modal, :popover-open, :fullscreen)";

  /** The element of the top layer that `element` is or lies in, `null` for one on the page. */
  const topOf = (element) => {
    let node = element;
    while (node && !node.matches(ABOVE_PAGE)) node = parentOf(node);
    return node;
  };

  /** The opacity `element` itself is painted with; without a box it has none. */
  const opacityOf = (element) => {
    const { display, opacity } = getComputedStyle(element);
    return display === "contents" ? 1 : Number(opacity || 1);
  };

  /**
   * The color of a stack of layers, outermost first; the opacity of a layer covers all above it, up to the next
   * element of the top layer: that is painted over the result of all before it.
   */
  const compose = (layers, under = WHITE, index = 0) => {
    const top = layers.findLastIndex(({ isTop }) => isTop);
    if (index === 0 && top > 0)
      return compose(layers.slice(top), compose(layers.slice(0, top), under));
    if (index === layers.length) return under;
    const { colors, opacity } = layers[index];
    const painted = compose(layers, colors.reduce(over, under), index + 1);
    return painted.map((channel, i) =>
      Math.round(under[i] + (channel - under[i]) * opacity),
    );
  };

  const layer = (element, ...colors) => ({
    colors,
    opacity: opacityOf(element),
    isTop: element.matches(ABOVE_PAGE),
  });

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

  /** Whether `inner` is `outer` or lies in it. */
  const holds = (outer, inner) => {
    for (let node = inner; node; node = parentOf(node))
      if (node === outer) return true;
    return false;
  };

  /** Whether the background color of `element` lets nothing behind it through, if its opacity does not. */
  const isCover = (element) => {
    // without a background on the root, that of the body is painted on the canvas, behind everything
    const root = getComputedStyle(document.documentElement);
    if (
      element === document.body &&
      !paints(root.backgroundColor) &&
      !hasPicture(root)
    ) {
      return false;
    }
    return covers(getComputedStyle(element).backgroundColor);
  };

  /** Whether `cover` hides `under`: neither it nor a layer between the two is half transparent. */
  const hides = (cover, under) => {
    for (let node = cover; node && !holds(node, under); node = parentOf(node)) {
      if (opacityOf(node) < 1) return false;
      // the opacity of what is around it does not count for an element of the top layer
      if (node.matches(ABOVE_PAGE)) return true;
    }
    return true;
  };

  /** Whether `element` is rendered and not fully transparent; `options` are those of `checkVisibility`. */
  const isShown = (element, options = {}) => {
    if (!element.checkVisibility) return true;
    if (element.checkVisibility({ ...options, checkOpacity: true }))
      return true;
    // an element without a box is never visible for it, but its pseudo-elements and children are painted
    if (getComputedStyle(element).display === "contents") {
      const parent = parentOf(element);
      return !parent || isShown(parent, options);
    }
    // it counts the opacity of all ancestors, also of those that do not count for the top layer
    if (!element.checkVisibility(options)) return false;
    for (let node = element; node; node = parentOf(node)) {
      if (opacityOf(node) === 0) return false;
      if (node.matches(ABOVE_PAGE)) return true;
    }
    return true;
  };

  const showsSomething = (element) => {
    if (!isShown(element)) return false;
    const style = getComputedStyle(element);
    return (
      element instanceof SVGElement ||
      element.matches(REPLACED) ||
      hasPicture(style) ||
      paints(style.backgroundColor)
    );
  };

  /** Whether a pseudo-element with `style` is seen, and with a picture or a background. */
  const drawsBox = (style) =>
    style.display !== "none" &&
    style.visibility === "visible" &&
    Number(style.opacity || 1) > 0 &&
    (hasPicture(style) || paints(style.backgroundColor));

  /** Whether `::before` or `::after` with `style` is generated. */
  const isGenerated = (style) =>
    !["", "none", "normal"].includes(style.content) && style.display !== "none";

  /** Whether `::before` or `::after` with `style` is generated and paints a picture or a background. */
  const drawsPseudo = (style) =>
    isGenerated(style) &&
    (drawsBox(style) ||
      (/url\(|gradient\(/.test(style.content) &&
        style.visibility === "visible" &&
        Number(style.opacity || 1) > 0));

  // `:is` passes over a selector the browser does not know
  const TOP_LAYER = ":is(:modal, :popover-open)";

  /** Whether `element` has a `::backdrop` that paints. */
  const drawsBackdrop = (element) =>
    element.matches(TOP_LAYER) &&
    drawsBox(getComputedStyle(element, "::backdrop"));

  // on the root while no pseudo-element takes pointer events, so an element is hit only at its own box
  const BOXES = "data-helix-contrast-boxes";
  // marks the element that takes none itself then, but its pseudo-element does
  const PROBE = "data-helix-contrast-probe";

  /** The elements whose own box is painted at the point, topmost first; `probed` stands for its `which`. */
  const boxesAt = (x, y, probed, which) => {
    document.documentElement.setAttribute(BOXES, "");
    probed?.setAttribute(PROBE, which);
    const hit = document.elementsFromPoint(x, y);
    probed?.removeAttribute(PROBE);
    document.documentElement.removeAttribute(BOXES);
    return hit;
  };

  /** Whether `::before` or `::after` of `element` paints something at the point, over all `covers`. */
  const pseudoPaintsAt = (element, x, y, covers = []) =>
    isShown(element) &&
    ["before", "after"].some((which) => {
      if (!drawsPseudo(getComputedStyle(element, `::${which}`))) return false;
      const hit = boxesAt(x, y, element, which);
      const at = hit.indexOf(element);
      // the order of painting counts: a positioned one is painted over a card in the element
      return at >= 0 && !hit.slice(0, at).some((e) => covers.includes(e));
    });

  /** Whether hit testing can find `element` where its own box is not: at a pseudo-element of it. */
  const reachesOut = (element) =>
    element.matches(TOP_LAYER) ||
    ["::before", "::after"].some((which) =>
      isGenerated(getComputedStyle(element, which)),
    );

  /** Whether hit testing passes over `element` although all takes pointer events: it is inert, or wins over that. */
  const isPassedOver = (element) => {
    const style = getComputedStyle(element);
    return (
      !!element.closest("[inert]") ||
      style.interactivity === "inert" ||
      style.pointerEvents === "none"
    );
  };

  const MODAL = ":is(dialog:modal)";

  /**
   * What is painted on the page and hit testing cannot find: the own box (`which` is empty), a pseudo-element or
   * the backdrop of an element. The backdrop of a popover is never found. What is not found only because of an
   * open modal dialog has `byModal`: it is found for a control in the same dialog.
   */
  const findUnreachable = () => {
    const hasModal = document.querySelectorAll(MODAL).length > 0;
    const found = [];
    for (const element of document.querySelectorAll("*")) {
      const passedOver = isPassedOver(element);
      const add = (which, isPassed = passedOver) => {
        if (isPassed || hasModal)
          found.push({ element, which, byModal: !isPassed });
      };
      const isSeen = getComputedStyle(element).visibility === "visible";
      if (isSeen && showsSomething(element)) add("");
      for (const which of ["::before", "::after"]) {
        const style = getComputedStyle(element, which);
        if (drawsPseudo(style) && isShown(element))
          add(which, passedOver || style.pointerEvents === "none");
      }
      // the browser keeps the backdrop of a popover from taking pointer events, whatever a page says; the opacity
      // of the element does not count for its backdrop
      if (drawsBackdrop(element) && element.checkVisibility?.() !== false)
        add("::backdrop", passedOver || !element.matches(MODAL));
    }
    return found;
  };

  const contains = (rect, x, y) =>
    x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;

  // the boxes that `overflow` applies to: not a row of a table, for one
  const CLIPPING =
    /^(block|inline-block|flow-root|list-item|(inline-)?(flex|grid)|table-cell)$/;

  /** Whether a scrolling or clipping box from `parent` on cuts off the point for a child with `position`. */
  const isClipped = (parent, position, x, y) => {
    for (let node = parent; node; node = parentOf(node)) {
      // the overflow of the body and the root is that of the viewport
      if (position === "fixed" || node === document.body) return false;
      const style = getComputedStyle(node);
      // it has no box, so it neither cuts off nor positions anything
      if (style.display === "contents") continue;
      // what is positioned is not cut off by a box that does not position it
      if (position === "absolute" && style.position === "static") continue;
      if (
        ["hidden", "auto", "scroll"].includes(style.overflowX) &&
        CLIPPING.test(style.display) &&
        !contains(node.getBoundingClientRect(), x, y)
      ) {
        return true;
      }
      if (node.matches(TOP_LAYER)) return false;
      position = style.position;
    }
    return false;
  };

  /** Whether something of `findUnreachable` can be painted at the point. */
  const canBeAt = ({ element, which }, x, y) => {
    if (which === "::backdrop") return true;
    // a script cannot read the box of a pseudo-element, and it can overflow its element or be moved out of it
    if (which) {
      const { position } = getComputedStyle(element, which);
      return !isClipped(element, position, x, y);
    }
    const { position } = getComputedStyle(element);
    const rects = [...element.getClientRects()];
    return (
      rects.some((rect) => contains(rect, x, y)) &&
      (element.matches(TOP_LAYER) ||
        !isClipped(parentOf(element), position, x, y))
    );
  };

  /** Whether `element` is surely painted as one, with nothing from outside between its descendants. */
  const isStackingContext = (element) => {
    if (element.matches(TOP_LAYER)) return true;
    const style = getComputedStyle(element);
    // without a box it is none, and with `preserve-3d` its children can share a space with what is outside
    if (style.display === "contents" || style.transformStyle === "preserve-3d")
      return false;
    return (
      ["fixed", "sticky"].includes(style.position) ||
      (style.position !== "static" && style.zIndex !== "auto") ||
      style.isolation === "isolate" ||
      (style.transform !== "none" && style.display !== "inline")
    );
  };

  /**
   * Whether `cover`, an opaque ancestor of `box`, surely hides something of `findUnreachable` from it. Hit
   * testing cannot tell their order, so it follows from the rules of painting; in doubt it is not hidden.
   */
  const surelyHides = (box, cover, { element, which }) => {
    if (holds(cover, element) || !hides(cover, element)) return false;
    // whether the control lies in an element of the top layer that `cover` is not in: then something can be painted
    // over all of the cover and still below the control
    const top = topOf(cover);
    const isApart = topOf(box) !== top;
    if (isApart) {
      if (which === "::backdrop") return false;
      const other = topOf(element);
      // the page lies below the whole top layer, and the order in the top layer is that of opening
      if (other !== top) return !other;
    }
    // the background of an ancestor lies below all in it
    if (!which && holds(element, cover)) return true;
    const branch = [];
    let common = element;
    for (; common && !holds(common, cover); common = parentOf(common))
      branch.push(getComputedStyle(common));
    if (which) branch.push(getComputedStyle(element, which));
    const around = [];
    for (let node = cover; node && node !== common; node = parentOf(node))
      around.push(node);
    // it lies below all in this ancestor or above all in it, also above a control in it
    if (!isApart && around.some(isStackingContext)) return true;
    const styles = around.map((node) => getComputedStyle(node));
    const isLifted = styles.some(
      ({ display, position }) =>
        display !== "contents" && position !== "static",
    );
    if (!isLifted || styles.some(({ zIndex }) => Number(zIndex) < 0))
      return false;
    // `order` and a shared 3d space change the order of painting
    if ([...branch, ...styles].some(({ order }) => Number(order) !== 0))
      return false;
    const spaces = [...branch, ...styles];
    // an ancestor without a box hands its children to the next one
    for (let node = common; node; node = parentOf(node)) {
      const style = getComputedStyle(node);
      spaces.push(style);
      if (style.display !== "contents") break;
    }
    if (spaces.some((style) => style.transformStyle === "preserve-3d"))
      return false;
    // the cover is painted in the order of the document with all that is lifted out of the flow. What comes later can
    // be lifted too, by more properties than can be listed here, so only what comes earlier surely lies below
    const isEarlier =
      common === element
        ? which === "::before"
        : element.compareDocumentPosition(cover) ===
          Node.DOCUMENT_POSITION_FOLLOWING;
    return isEarlier && !branch.some((style) => Number(style.zIndex) > 0);
  };

  /** What `read` returns while `element` is in view; the scroll positions are put back. */
  const inView = (element, read) => {
    const box = element.getBoundingClientRect();
    // a scrolling box can have its center scrolled away, also inside the viewport
    const center = document.elementsFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    if (
      box.top >= 0 &&
      box.left >= 0 &&
      box.bottom <= innerHeight &&
      box.right <= innerWidth &&
      center.includes(element)
    ) {
      return read();
    }
    const scrolled = [];
    for (let node = parentOf(element); node; node = parentOf(node))
      scrolled.push([node, node.scrollLeft, node.scrollTop]);
    element.scrollIntoView({
      block: "center",
      inline: "center",
      behavior: "instant",
    });
    const result = read();
    for (const [node, left, top] of scrolled)
      node.scrollTo({ left, top, behavior: "instant" });
    return result;
  };

  /** Whether the background of `node`, the root or the body in its place, is painted on the whole canvas. */
  const onCanvas = (node) => {
    const root = document.documentElement;
    if (node === root) return true;
    if (node !== document.body) return false;
    const style = getComputedStyle(root);
    return !paints(style.backgroundColor) && !hasPicture(style);
  };

  /** What of `findUnreachable` can lie behind `box`, wherever that is. */
  const unreachableFor = (box) => {
    const top = topOf(box);
    let modal = box;
    while (modal && !modal.matches(MODAL)) modal = parentOf(modal);
    return unreachable.filter(({ element, which, byModal }) => {
      if (holds(box, element)) return false;
      if (byModal && modal && holds(modal, element)) return false;
      // a backdrop lies above the page, and that of an ancestor is read from its styles
      if (which === "::backdrop") return !!top && !holds(element, box);
      return which || !onCanvas(element);
    });
  };

  /**
   * The surface behind `box` at a point, as layers, or the reason why it cannot be measured. `behind` are the
   * elements hit there below `box`, `boxes` those of them whose own box is there, `unreached` what cannot be hit.
   */
  const surfaceAt = (box, ancestors, behind, boxes, unreached, x, y) => {
    const pseudo = {
      reason: "a picture or background of a pseudo-element lies behind it",
    };
    const backdrop = { reason: "the backdrop of a dialog lies behind it" };
    const layers = [];
    const covering = [];
    for (const node of ancestors) {
      const isBehind = onCanvas(node) || boxes.includes(node);
      const style = getComputedStyle(node);
      const covers = covering.filter((cover) => hides(cover, node));
      // its pseudo-element can lie behind the control also where the ancestor itself does not
      if (pseudoPaintsAt(node, x, y, covers)) return pseudo;
      if (isBehind && hasPicture(style) && !covers.length)
        return { reason: "a background picture or gradient lies behind it" };
      if (isBehind && isCover(node)) covering.push(node);
      // the backdrop lies below the whole dialog, so the opacity of the dialog counts too
      if (
        drawsBackdrop(node) &&
        !covering.some((cover) => hides(cover, parentOf(node)))
      ) {
        return backdrop;
      }
      layers.unshift(
        layer(node, ...(isBehind ? [style.backgroundColor] : [])),
      );
    }
    const inFront = [];
    for (const element of behind) {
      if (ancestors.includes(element)) {
        if (boxes.includes(element) && isCover(element)) inFront.push(element);
        continue;
      }
      if (inFront.some((cover) => hides(cover, element))) continue;
      if (showsSomething(element)) {
        return {
          reason:
            "a picture or an element that is no ancestor of it lies behind it",
        };
      }
      if (pseudoPaintsAt(element, x, y)) return pseudo;
      if (drawsBackdrop(element)) return backdrop;
    }
    const isOpen = unreached.some(
      (item) =>
        canBeAt(item, x, y) &&
        !covering.some((cover) => surelyHides(box, cover, item)),
    );
    if (isOpen) {
      return {
        reason:
          "a picture or an element that hit testing cannot reach can lie behind it",
      };
    }
    return { layers };
  };

  /** The layers behind `box`, at nine points of it, or the reason why they cannot be measured. */
  const surfaceOf = (box) =>
    inView(box, () => {
      const ancestors = [];
      for (let node = parentOf(box); node; node = parentOf(node))
        ancestors.push(node);
      const loose = ancestors.some(reachesOut);
      const unreached = unreachableFor(box);
      const below = (stack) =>
        stack
          .slice(stack.indexOf(box) + 1)
          .filter((element) => !holds(box, element));
      const { left, right, top, bottom, width, height } =
        box.getBoundingClientRect();
      let surface;
      for (const x of [left + 1, left + width / 2, right - 1]) {
        for (const y of [top + 1, top + height / 2, bottom - 1]) {
          const stack = document.elementsFromPoint(x, y);
          const boxes = loose ? boxesAt(x, y) : stack;
          if (!stack.includes(box) || !boxes.includes(box)) continue;
          const here = surfaceAt(
            box,
            ancestors,
            below(stack),
            below(boxes),
            unreached,
            x,
            y,
          );
          if (!here.layers) return here;
          if (surface && !same(compose(surface.layers), compose(here.layers))) {
            return { reason: "its surface is not the same at all its points" };
          }
          surface = here;
        }
      }
      return surface ?? { reason: "no point of it can be looked at" };
    });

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
    if (!isShown(element, { checkVisibilityCSS: true })) return false;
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
  // hit testing passes over what takes no pointer events, but that is painted too
  // (a constructed sheet, as a policy of the page can block a style element; the layer wins over an !important of
  // the page, but not over one in a style attribute or an earlier layer: that is left to `unreachable`)
  const hittable = new CSSStyleSheet();
  hittable.replaceSync(`@layer helix-contrast {
    *, *::before, *::after, *::backdrop { pointer-events: auto !important }
    [${BOXES}]::before, [${BOXES}]::after, [${BOXES}]::backdrop,
    [${BOXES}] *::before, [${BOXES}] *::after, [${BOXES}] *::backdrop,
    [${PROBE}] { pointer-events: none !important }
    [${PROBE}="before"]::before, [${PROBE}="after"]::after { pointer-events: auto !important }
  }`);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, hittable];
  const unreachable = findUnreachable();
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
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
    (sheet) => sheet !== hittable,
  );
  return { failed, notMeasured };
}
