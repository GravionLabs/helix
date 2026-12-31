import { expect, type Page, test } from '@playwright/test';
import { measureControlContrast } from '../../../projects/lint/contrast.mjs';

// `measureControlContrast` of helix-lint on small pages: it needs a browser that paints. `#909090` is 3.2:1 on
// white, `#a0a0a0` is 2.6:1.

const measure = async (page: Page, body: string) => {
  await page.setContent(`<!doctype html><body style="margin:8px;background:#fff">${body}</body>`);
  return page.evaluate(measureControlContrast);
};
const failedOf = async (page: Page, body: string) =>
  (await measure(page, body)).failed.map(({ selector }) => selector);

const button = (style: string, attributes = '') =>
  `<button id="b" ${attributes} style="border:0;background:none;${style}">Run</button>`;
const bordered = (color: string, attributes = '') =>
  button(`border:1px solid ${color}`, attributes);

test('a border is compared with the surface behind it', async ({ page }) => {
  expect(await failedOf(page, bordered('#909090'))).toEqual([]);
  expect((await measure(page, bordered('#a0a0a0'))).failed).toEqual([
    {
      selector: '#b',
      color: 'rgb(160, 160, 160)',
      surface: 'rgb(255, 255, 255)',
      ratio: 2.61,
    },
  ]);
});

test('without a border the background is compared', async ({ page }) => {
  expect(await failedOf(page, button('background:#909090'))).toEqual([]);
  expect(await failedOf(page, button('background:#a0a0a0'))).toEqual(['#b']);
  // a transparent border is no border
  expect(await failedOf(page, button('background:#909090;border:1px solid transparent'))).toEqual(
    [],
  );
});

test('a disabled or invisible control is left out, an enabled and visible one is not', async ({
  page,
}) => {
  expect(await failedOf(page, bordered('#a0a0a0'))).toEqual(['#b']);
  for (const body of [
    bordered('#a0a0a0', 'disabled'),
    bordered('#a0a0a0', 'aria-disabled="true"'),
    `<fieldset disabled style="border:0">${bordered('#a0a0a0')}</fieldset>`,
    bordered('#a0a0a0', 'hidden'),
    `<div style="opacity:0">${bordered('#a0a0a0')}</div>`,
    `<div style="visibility:hidden">${bordered('#a0a0a0')}</div>`,
  ]) {
    expect(await failedOf(page, body), body).toEqual([]);
  }
});

test('a link and a text button without a border or a background are left out', async ({ page }) => {
  const text = `<a href="#x">Link</a>${button('')}${button('background:#fff')}`;
  expect(await measure(page, text)).toEqual({ failed: [], notMeasured: [] });
  const drawn = '<a id="a" href="#x" style="border:1px solid #a0a0a0">Link</a>';
  expect(await failedOf(page, drawn)).toEqual(['#a']);
  // a field that is only told apart by a background like its surface is not seen
  expect(await failedOf(page, '<input id="i" style="border:0;background:#fff">')).toEqual(['#i']);
});

test('a half transparent color is measured as it is painted', async ({ page }) => {
  expect(await failedOf(page, bordered('rgb(0 0 0 / 50%)'))).toEqual([]);
  expect(await failedOf(page, bordered('rgb(0 0 0 / 30%)'))).toEqual(['#b']);
  expect(await failedOf(page, `<div style="opacity:0.4">${bordered('#000')}</div>`)).toEqual([
    '#b',
  ]);
  expect(await failedOf(page, `<div style="opacity:0.8">${bordered('#000')}</div>`)).toEqual([]);
});

test('a color-mix result is measured', async ({ page }) => {
  expect(await failedOf(page, bordered('color-mix(in srgb, #000 50%, #fff)'))).toEqual([]);
  expect(await failedOf(page, bordered('color-mix(in oklab, #000 20%, #fff)'))).toEqual(['#b']);
});

test('nested surfaces are painted on one another', async ({ page }) => {
  const nested = (color: string) =>
    `<div style="background:#000;padding:4px"><div style="background:rgb(255 255 255 / 10%);padding:4px">
      ${bordered(color)}</div></div>`;
  expect(await failedOf(page, nested('#909090'))).toEqual([]);
  expect(await failedOf(page, nested('#505050'))).toEqual(['#b']);
});

test('a background picture is returned as not measured', async ({ page }) => {
  const picture = 'linear-gradient(red, blue)';
  expect(
    await measure(page, `<div style="background:${picture}">${bordered('#000')}</div>`),
  ).toEqual({
    failed: [],
    notMeasured: [{ selector: '#b', reason: expect.stringContaining('picture') }],
  });
  expect((await measure(page, button(`background-image:${picture}`))).notMeasured).toHaveLength(1);
  // an opaque surface in front of the picture hides it
  const covered = `<div style="background:${picture}"><div style="background:#fff">${bordered('#000')}</div></div>`;
  expect(await measure(page, covered)).toEqual({ failed: [], notMeasured: [] });
  expect((await measure(page, '<input type="range">')).notMeasured).toHaveLength(1);
});

const PICTURE = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/>";

test('a control over a picture or another element that is no ancestor is not measured', async ({
  page,
}) => {
  const at = 'position:absolute;left:10px;width:200px;height:100px';
  const over = (behind: string) =>
    `${behind}${button('position:absolute;left:20px;top:20px;border:1px solid #000')}`;
  for (const behind of [
    `<img src="${PICTURE}" style="${at};top:0;background:#111">`,
    `<div style="${at};top:0;background:#111"></div>`,
    `<div style="${at};top:0;background:#111;pointer-events:none"></div>`,
    `<canvas style="${at};top:0"></canvas>`,
    `<video style="${at};top:0"></video>`,
    `<svg style="${at};top:0"></svg>`,
  ]) {
    expect(await measure(page, over(behind)), behind).toEqual({
      failed: [],
      notMeasured: [{ selector: '#b', reason: expect.stringContaining('no ancestor') }],
    });
  }
  // beside the control, without paint of its own, or behind an opaque ancestor, nothing lies behind it
  for (const body of [
    over(`<img src="${PICTURE}" style="${at};top:300px">`),
    over(`<div style="${at};top:0"></div>`),
    over(`<div style="${at};top:0;background:#111;opacity:0"></div>`),
    `<img src="${PICTURE}" style="${at};top:0"><div style="position:relative;background:#fff;height:100px">
      ${bordered('#000')}</div>`,
  ]) {
    expect(await measure(page, body), body).toEqual({ failed: [], notMeasured: [] });
  }
});

test('a control outside the viewport is looked at too, and the page stays where it was', async ({
  page,
}) => {
  const body = `<div style="height:2000px"></div><div style="position:relative;height:100px">
    <img src="${PICTURE}" style="position:absolute;width:200px;height:100px">
    ${button('position:relative;border:1px solid #000')}</div>`;
  expect((await measure(page, body)).notMeasured).toHaveLength(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('a half transparent layer does not hide a picture', async ({ page }) => {
  const layered = (outer: string, inner: string) =>
    `<div style="background:linear-gradient(red, blue)"><div style="${outer}">
      <div style="${inner}">${bordered('#000')}</div></div></div>`;
  for (const body of [
    layered('', 'background:#fff;opacity:0.6'),
    layered('opacity:0.6', 'background:#fff'),
  ]) {
    expect((await measure(page, body)).notMeasured, body).toHaveLength(1);
  }
  for (const body of [layered('', 'background:#fff'), layered('background:#fff', 'opacity:0.6')]) {
    expect(await measure(page, body), body).toEqual({ failed: [], notMeasured: [] });
  }
});

test('the box around a borderless field is its boundary, a card around it is not', async ({
  page,
}) => {
  const input = '<input style="border:0;background:none">';
  const box = (color: string) =>
    `<div id="box" style="border:1px solid ${color};display:inline-block">${input}</div>`;
  expect(await failedOf(page, box('#909090'))).toEqual([]);
  expect(await failedOf(page, box('#a0a0a0'))).toEqual(['#box']);
  const card = `<div style="border:1px solid #a0a0a0;height:200px">${input}</div>`;
  expect(await failedOf(page, card)).toEqual([]);
});

test('a picture or background in a pseudo-element behind a control is not passed', async ({
  page,
}) => {
  const notMeasured = {
    failed: [],
    notMeasured: [{ selector: '#b', reason: expect.stringContaining('pseudo-element') }],
  };
  const styled = (css: string, body: string) => `<style>${css}</style>${body}`;
  const cover = 'content:"";position:absolute;inset:0';
  const inBox = `<div class="o" style="position:relative;padding:20px">
    ${button('position:relative;border:1px solid #000')}</div>`;
  const onSibling = `<div class="o" style="position:absolute;left:0;top:0"></div>
    ${button('position:relative;margin:20px;border:1px solid #000')}`;
  for (const body of [
    styled(`.o::before{${cover};background:#111}`, inBox),
    styled(`.o::after{${cover};background:linear-gradient(#000, #111)}`, inBox),
    styled(`.o::before{${cover};width:300px;height:100px;background:#111}`, onSibling),
  ]) {
    expect(await measure(page, body), body).toEqual(notMeasured);
  }
  // not generated, not painted, away from the control, or behind an opaque surface
  for (const body of [
    styled('.o::before{position:absolute;inset:0;background:#111}', inBox),
    styled(`.o::before{${cover}}`, inBox),
    styled(`.o::before{${cover};background:#111;opacity:0}`, inBox),
    styled(
      '.o::after{content:"";position:absolute;left:0;top:0;width:4px;height:4px;background:#111}',
      inBox,
    ),
    styled(
      `.o::before{${cover};background:#111}`,
      `<div class="o" style="position:relative"><div style="position:relative;background:#fff;padding:20px">
        ${bordered('#000')}</div></div>`,
    ),
  ]) {
    expect(await measure(page, body), body).toEqual({ failed: [], notMeasured: [] });
  }
});

test('a pseudo-element painted over an opaque card in its element is not hidden by it', async ({
  page,
}) => {
  const inCard = (pseudo: string, card: string, inCardOnly = '') => `<style>
    .o{position:relative} .o::${pseudo}} .card{background:#fff;padding:20px;${card}} ${inCardOnly}</style>
    <div class="o"><div class="card">${button('position:relative;border:1px solid #000')}</div></div>`;
  const cover = 'content:"";position:absolute;inset:0';
  for (const pseudo of [
    `before{${cover};background:#111`,
    `after{${cover};background:linear-gradient(#000, #111)`,
    `before{${cover};background:rgb(0 0 0 / 80%)`,
  ]) {
    expect(await measure(page, inCard(pseudo, '')), pseudo).toEqual({
      failed: [],
      notMeasured: [{ selector: '#b', reason: expect.stringContaining('pseudo-element') }],
    });
  }
  // a clear pseudo-element of the card on top does not lift the card itself
  const lifted = '.card::after{content:"";position:absolute;inset:0;z-index:2}';
  const before = `before{${cover};background:#111`;
  expect((await measure(page, inCard(before, '', lifted))).notMeasured).toHaveLength(1);
  // a positioned card is painted over it
  expect(await measure(page, inCard(before, 'position:relative'))).toEqual({
    failed: [],
    notMeasured: [],
  });
});

test('a card below a clear pseudo-element of its own is still the surface', async ({ page }) => {
  const card = (color: string) => `<style>.card::after{content:"";position:absolute;inset:0}</style>
    <div class="card" style="position:relative;background:#111;padding:20px">${bordered(color)}</div>`;
  expect(await failedOf(page, card('#222'))).toEqual(['#b']);
  expect(await measure(page, card('#ddd'))).toEqual({ failed: [], notMeasured: [] });
});

test('the backdrop of a modal dialog behind a control is not passed', async ({ page }) => {
  const measureOpen = async (css: string, content: string, open = 'dialog') => {
    await page.setContent(`<!doctype html><style>dialog,[popover]{border:0;padding:40px;overflow:visible}
      ${css}</style><body style="background:#fff"><dialog>${content}</dialog>
      <div popover="manual">${content.replace('id="b"', 'id="p"')}</div></body>`);
    await page.evaluate((what) => {
      if (what.includes('dialog')) document.querySelector('dialog')!.showModal();
      if (what.includes('popover')) document.querySelector<HTMLElement>('[popover]')!.showPopover();
    }, open);
    return page.evaluate(measureControlContrast);
  };
  const notMeasured = (selector: string) => ({
    failed: [],
    notMeasured: [{ selector, reason: expect.stringContaining('backdrop') }],
  });
  const clear = 'dialog,[popover]{background:none}';
  const dark = 'dialog::backdrop,[popover]::backdrop{background:#111}';
  const outside = (color: string) =>
    button(`position:absolute;left:0;top:-60px;border:1px solid ${color}`);
  for (const [css, content] of [
    [clear + dark, bordered('#000')],
    [clear + dark, bordered('#ddd')],
    [`${dark}dialog{background:#fff;opacity:0.5}`, bordered('#000')],
    // a close button beside the box of the dialog
    [`${dark}dialog{background:#fff}`, outside('#000')],
  ]) {
    expect(await measureOpen(css, content), css).toEqual(notMeasured('#b'));
  }
  expect(await measureOpen(clear + dark, bordered('#000'), 'popover')).toEqual(notMeasured('#p'));

  // hidden by the dialog or by a card in it, or without paint
  const white = `${dark}dialog{background:#fff}`;
  expect(await measureOpen(white, bordered('#000'))).toEqual({ failed: [], notMeasured: [] });
  expect((await measureOpen(white, bordered('#ddd'))).failed).toEqual([
    expect.objectContaining({ selector: '#b', surface: 'rgb(255, 255, 255)' }),
  ]);
  const card = `<div style="background:#fff">${bordered('#000')}</div>`;
  expect(await measureOpen(clear + dark, card)).toEqual({ failed: [], notMeasured: [] });
  const none = `${clear}dialog::backdrop{background:none}`;
  expect(await measureOpen(none, bordered('#000'))).toEqual({ failed: [], notMeasured: [] });
  expect((await measureOpen(none, bordered('#ddd'))).failed).toHaveLength(1);
});

test('what takes no pointer events is found under a policy that blocks style elements', async ({
  page,
}) => {
  const measureStrict = async (css: string, body: string) => {
    await page.route('http://strict.test/', (route) =>
      route.fulfill({
        contentType: 'text/html',
        headers: { 'content-security-policy': "style-src 'self' 'nonce-a'" },
        body: `<!doctype html><style nonce="a">body{background:#fff}
          button{position:absolute;left:20px;top:20px;background:none}
          .box{position:absolute;left:0;top:0;width:200px;height:100px;background:#111}
          ${css}</style>${body}`,
      }),
    );
    await page.goto('http://strict.test/');
    const result = await page.evaluate(measureControlContrast);
    // nothing of the function stays on the page
    expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0);
    await page.unroute('http://strict.test/');
    return result;
  };
  const beside = '<div class="box"></div><button id="b">Run</button>';
  const inside = '<div class="box"><button id="b">Run</button></div>';
  for (const none of ['pointer-events:none', 'pointer-events:none!important']) {
    expect(await measureStrict(`.box{${none}} button{border:1px solid #000}`, beside)).toEqual({
      failed: [],
      notMeasured: [{ selector: '#b', reason: expect.stringContaining('no ancestor') }],
    });
    expect(
      (await measureStrict(`.box{${none}} button{border:1px solid #222}`, inside)).failed,
    ).toEqual([expect.objectContaining({ selector: '#b', ratio: 1.18 })]);
    expect(await measureStrict(`.box{${none}} button{border:1px solid #ddd}`, inside)).toEqual({
      failed: [],
      notMeasured: [],
    });
  }
});

const UNREACHED = {
  failed: [],
  notMeasured: [{ selector: '#b', reason: expect.stringContaining('cannot reach') }],
};
const PASSED = { failed: [], notMeasured: [] };

test('what is inert or keeps taking no pointer events behind a control is not passed', async ({
  page,
}) => {
  const at = 'position:absolute;left:0;top:0;width:200px;height:100px';
  const over = (behind: string, color = '#000') =>
    `${behind}${button(`position:relative;border:1px solid ${color}`)}`;
  const layered = (css: string) => `<style>@layer page{${css}}</style>`;
  const none = 'pointer-events:none!important';
  const before = 'content:"";position:absolute;inset:0;background:#111';
  for (const body of [
    over(`<img inert src="${PICTURE}" style="${at};background:#111">`),
    over(`<div inert style="${at};background:#111"></div>`),
    over(`<div inert style="${at};background:#111"></div>`, '#222'),
    over(`<div inert style="${at};background:linear-gradient(#000, #111)"></div>`),
    over(`<div inert><div style="${at};background:#111"></div></div>`),
    over(`<div style="${at};background:#111;${none}"></div>`),
    over(`${layered(`.o{${none}}`)}<div class="o" style="${at};background:#111"></div>`),
    over(`${layered(`.o::before{${none};${before}}`)}<div class="o" style="${at}"></div>`),
    over(`<style>.o::before{${before}}</style><div inert class="o" style="${at}"></div>`),
    // an ancestor
    `<div style="background:#111;${none}">${button('border:1px solid #222;pointer-events:auto')}</div>`,
    // in the opaque card of the control, or painted over a card that is not positioned
    `<div style="position:relative;background:#fff">${over(`<div inert style="${at};background:#111"></div>`)}</div>`,
    `<div inert style="${at};background:#111"></div><div style="background:#fff">${over('')}</div>`,
    `<div inert style="${at};background:#111;z-index:1"></div><div style="position:relative;background:#fff">
      ${button('position:relative;z-index:2;border:1px solid #000')}</div>`,
  ]) {
    expect(await measure(page, body), body).toEqual(UNREACHED);
  }
  // beside the control, cut off, not painted, or behind an opaque ancestor
  const box = `<div inert style="${at};background:#111"></div>`;
  for (const body of [
    over(`<div inert style="${at};top:300px;background:#111"></div>`),
    over(`<div inert style="position:relative;height:0;overflow:hidden">${box}</div>`),
    over(`<div inert style="${at}"></div>`),
    over(`<div inert style="${at};background:#111;visibility:hidden"></div>`),
    over(`<div inert style="${at};background:#111;opacity:0"></div>`),
    `${box}<div style="position:relative;background:#fff">${over('')}</div>`,
    `<div style="position:relative;z-index:0;background:#fff">${over('')}</div>${box}`,
  ]) {
    expect(await measure(page, body), body).toEqual(PASSED);
  }
});

test('a pseudo-element of an inert element can lie outside its box', async ({ page }) => {
  const over = (pseudo: string, wrapper = '') => `<style>.o::before{content:"";width:200px;
    height:100px;background:#111;${pseudo}}</style><div style="${wrapper}">
    <div inert class="o" style="height:10px"></div></div>
    ${button('position:absolute;left:20px;top:20px;border:1px solid #000')}`;
  for (const pseudo of [
    'display:block',
    'float:left',
    'display:block;margin-top:-20px',
    'display:block;height:1px;scale:1 200',
  ]) {
    expect(await measure(page, over(pseudo)), pseudo).toEqual(UNREACHED);
  }
  // cut off before it reaches the control
  expect(await measure(page, over('display:block', 'height:5px;overflow:hidden'))).toEqual(PASSED);
});

test('an inert element later in the document can be painted over the card of a control', async ({
  page,
}) => {
  const card = (behind: string) => `<div style="position:relative;background:#fff;height:60px">
    ${button('position:relative;z-index:2;border:1px solid #000')}</div>${behind}`;
  const later = (style: string) =>
    `<div inert style="margin-top:-60px;height:60px;background:#111;${style}"></div>`;
  for (const style of [
    'content-visibility:auto',
    'transform-style:preserve-3d',
    'offset-path:path("M 0 0 L 1 0")',
    'opacity:0.99',
  ]) {
    expect(await measure(page, card(later(style))), style).toEqual(UNREACHED);
  }
  // an earlier one lies below the card
  const earlier = '<div inert style="height:60px;margin-bottom:-60px;background:#111"></div>';
  expect(await measure(page, earlier + card(''))).toEqual(PASSED);
});

test('an earlier element that is painted later than the card is not passed', async ({ page }) => {
  const pair = (parent: string, behind: string, card = '') => `<div style="${parent}">
    <div inert style="height:100px;background:#111;${behind}"></div>
    <div style="position:relative;background:#fff;height:100px;${card}">
      ${button('position:relative;z-index:2;border:1px solid #000')}</div></div>`;
  const cell = 'grid-area:1/1;position:relative;';
  const row = 'flex:0 0 200px;position:relative;';
  const space = 'transform-style:preserve-3d';
  const up = 'margin-bottom:-100px;';
  for (const [parent, behind, card] of [
    ['display:grid', `${cell}order:1`, cell],
    ['display:grid', cell, `${cell}order:-1`],
    ['display:flex', `${row}order:1;margin-left:-200px`, row],
    [space, `${up}transform:translateZ(1px)`, ''],
    // the card shares the space of its parent, so the control can lie before the element and the card behind it
    [space, `${up}transform:translateZ(1px)`, `${space};transform:translateZ(0)`],
  ]) {
    const body = pair(parent, behind, card);
    expect(await measure(page, body), body).toEqual(UNREACHED);
  }
  expect(await measure(page, pair('display:grid', cell, cell))).toEqual(PASSED);
  expect(await measure(page, pair('', up))).toEqual(PASSED);
});

test('an element without a box neither cuts off, positions nor isolates', async ({ page }) => {
  const dark = 'position:absolute;left:0;top:0;width:200px;height:200px;background:#111';
  const clipped = (style: string) => `<div style="overflow:hidden;height:1px"><div style="${style}">
    <div inert style="${dark}"></div></div></div>
    ${button('position:relative;top:20px;border:1px solid #000')}`;
  expect(await measure(page, clipped('display:contents;position:relative'))).toEqual(UNREACHED);
  expect(await measure(page, clipped('position:relative'))).toEqual(PASSED);

  const isolated = (
    style: string,
  ) => `<div style="${style}"><div style="background:#fff;height:100px">
    ${button('position:relative;z-index:2;border:1px solid #000')}</div></div><div inert style="${dark}"></div>`;
  for (const style of ['isolation:isolate', 'position:relative;z-index:0']) {
    expect(await measure(page, isolated(`display:contents;${style}`)), style).toEqual(UNREACHED);
    expect(await measure(page, isolated(style)), style).toEqual(PASSED);
  }
  // but its pseudo-elements are painted
  const run = button('position:relative;border:1px solid #000');
  const before = `<style>.o::before{content:"";${dark}}</style>`;
  for (const body of [
    `${before}<div inert class="o" style="display:contents"></div>${run}`,
    `${before}<div class="o" style="display:contents"></div>${run}`,
    `${before}<div class="o" style="display:contents">${run}</div>`,
  ]) {
    expect((await measure(page, body)).notMeasured, body).toHaveLength(1);
  }
  const hidden = `<div style="display:none"><div inert class="o" style="display:contents"></div></div>`;
  expect(await measure(page, before + hidden + run)).toEqual(PASSED);

  // nor is it half transparent
  const faint = `<div style="display:contents;opacity:0.2">${bordered('#000')}</div>`;
  expect(await measure(page, faint)).toEqual(PASSED);
});

test('a row of a table does not cut off what overflows it', async ({ page }) => {
  const table = (row: string, cell: string) => `<table inert style="position:absolute;left:0;top:0;
    border-spacing:0"><tr style="height:1px;${row}"><td style="padding:0;${cell}"><div style="height:1px">
    <div style="width:200px;height:100px;background:#111"></div></div></td></tr></table>
    ${button('position:relative;top:20px;border:1px solid #000')}`;
  expect(await measure(page, table('overflow:hidden', ''))).toEqual(UNREACHED);
  expect(await measure(page, table('', 'overflow:hidden'))).toEqual(PASSED);
});

test('the backdrop of a popover behind another popover is not passed', async ({ page }) => {
  const measureOpen = async (color: string, css = '') => {
    await page.setContent(`<!doctype html><style>[popover]{border:0;padding:40px;background:none}
      #q{inset:auto 0 0 auto;margin:0;padding:10px} #q::backdrop{background:#111} ${css}</style><body style="background:#fff">
      ${bordered('#000').replace('id="b"', 'id="page"')}
      <div popover="manual" id="q"></div><div popover="manual" id="r">${bordered(color)}</div></body>`);
    await page.evaluate(() => {
      for (const id of ['q', 'r']) document.getElementById(id)!.showPopover();
    });
    return page.evaluate(measureControlContrast);
  };
  // the control on the page lies below the backdrop, so only the one in the popover is not measured
  for (const color of ['#000', '#ddd']) expect(await measureOpen(color)).toEqual(UNREACHED);
  expect(await measureOpen('#000', '#r{background:#fff}')).toEqual(PASSED);
  expect(await measureOpen('#000', '#q::backdrop{background:none}')).toEqual(PASSED);
});

/** The result for `body` with the popovers `ids` opened in this order. */
const measurePopovers = async (page: Page, body: string, ids = ['q', 'r']) => {
  await page.setContent(`<!doctype html><style>[popover]{border:0;margin:0;padding:40px;background:none;
    inset:0 auto auto 0} #q{padding:0}</style><body style="margin:0;background:#fff">${body}</body>`);
  await page.evaluate((all) => {
    for (const id of all) document.getElementById(id)!.showPopover();
  }, ids);
  return page.evaluate(measureControlContrast);
};
const popover = (id: string, content: string, attributes = '') =>
  `<div popover="manual" id="${id}" ${attributes}>${content}</div>`;

test('a card on the page hides nothing that lies between it and a popover in it', async ({
  page,
}) => {
  const card = (style: string, color = '#000') =>
    `<div style="background:#fff;height:720px;${style}">${popover('r', bordered(color))}</div>`;
  const backdrop = `<style>#q::backdrop{background:#111}</style>`;
  const dark = 'inert style="width:300px;height:200px;background:#111"';
  const over =
    '<div inert style="position:relative;margin-top:-720px;height:720px;background:#111">';
  for (const style of ['isolation:isolate', 'position:relative', 'position:relative;z-index:0']) {
    for (const color of ['#000', '#ddd']) {
      for (const body of [
        backdrop + popover('q', '') + card(style, color),
        backdrop + popover('q', '', 'style="opacity:0"') + card(style, color),
        popover('q', '', dark) + card(style, color),
        `${popover('q', '')}${card(style, color)}${over}</div>`,
      ]) {
        expect(await measurePopovers(page, body), body).toEqual(UNREACHED);
      }
    }
  }
  // an earlier element of the page is painted over a card with a negative index
  const earlier = '<div inert style="height:720px;margin-bottom:-720px;background:#111"></div>';
  const inPage = (style: string) =>
    `<div style="isolation:isolate">${popover('q', '')}${earlier}${card(style)}</div>`;
  expect(await measurePopovers(page, inPage('position:relative;z-index:-1'))).toEqual(UNREACHED);
  expect(await measurePopovers(page, inPage('position:relative'))).toEqual(PASSED);
  // without anything between them the card is the surface
  expect((await measurePopovers(page, popover('q', '') + card('', '#ddd'))).failed).toEqual([
    expect.objectContaining({ selector: '#b', surface: 'rgb(255, 255, 255)' }),
  ]);
});

test('a card in one popover hides the page from a popover in it, but no other popover', async ({
  page,
}) => {
  const dark = 'inert style="width:300px;height:200px;background:#111"';
  const nested = popover(
    'o',
    `<div style="background:#fff;height:200px;width:300px">${popover('r', bordered('#000'))}</div>`,
  );
  const page1 = '<div inert style="height:720px;background:#111"></div>';
  expect(await measurePopovers(page, page1 + nested, ['o', 'r'])).toEqual(PASSED);
  const between = popover('q', '', dark) + nested;
  expect(await measurePopovers(page, between, ['o', 'q', 'r'])).toEqual(UNREACHED);
});

test('the opacity of an ancestor does not count for a popover in it', async ({ page }) => {
  const faint = (outer: string, color: string, inner = '') =>
    `<div style="height:720px;${outer}">${popover('r', bordered(color), `style="${inner}"`)}</div>`;
  const run = (body: string) => measurePopovers(page, body, ['r']);
  for (const outer of ['opacity:0.2', 'opacity:0']) {
    expect(await run(faint(outer, '#000')), outer).toEqual(PASSED);
    expect((await run(faint(outer, '#ddd'))).failed, outer).toHaveLength(1);
  }
  // the ancestor is painted with its own opacity below the popover: #000 at 50% is a surface of #808080
  expect((await run(faint('opacity:0.5;background:#000', '#909090'))).failed).toEqual([
    expect.objectContaining({ color: 'rgb(144, 144, 144)', surface: 'rgb(128, 128, 128)' }),
  ]);
  expect(await run(faint('opacity:0.5;background:#000', '#000'))).toEqual(PASSED);
  // that of the popover itself counts
  expect((await run(faint('', '#000', 'opacity:0.2'))).failed).toHaveLength(1);
});

test('what lies below a clear modal dialog is not passed', async ({ page }) => {
  const measureOpen = async (css: string, content: string, behind: string) => {
    await page.setContent(`<!doctype html><style>dialog{border:0;padding:40px;background:none}
      dialog::backdrop{background:none} ${css}</style><body style="background:#fff">${behind}
      <dialog id="top">${content}</dialog></body>`);
    await page.evaluate(() => {
      document.querySelector<HTMLDialogElement>('#first')?.showModal();
      document.querySelector<HTMLDialogElement>('#top')!.showModal();
    });
    return page.evaluate(measureControlContrast);
  };
  const dark = '<div style="position:absolute;inset:0;background:#111"></div>';
  const first = '<dialog id="first"><div style="width:300px;height:100px"></div></dialog>';
  for (const [css, behind] of [
    ['', dark],
    ['#first{background:#111}', first],
    ['#first::backdrop{background:#111}', first],
  ]) {
    for (const color of ['#000', '#ddd']) {
      expect(await measureOpen(css, bordered(color), behind), css).toEqual(UNREACHED);
    }
    const white = `${css} #top{background:#fff}`;
    expect(await measureOpen(white, bordered('#000'), behind), white).toEqual(PASSED);
    expect((await measureOpen(white, bordered('#ddd'), behind)).failed, white).toHaveLength(1);
  }
  // a box in the dialog itself is found as always
  const card = `<div style="background:#111">${bordered('#ddd')}</div>`;
  expect(await measureOpen('', card, dark)).toEqual(PASSED);
});

test('an ancestor is a surface only where it lies behind the control', async ({ page }) => {
  const above = (color: string, card: string, outer = '') =>
    `<div style="padding-top:80px;${outer}"><div style="position:relative;height:60px;background:${card}">
      ${button(`position:absolute;left:20px;top:-50px;border:1px solid ${color}`)}</div></div>`;
  const gradient = 'background:linear-gradient(#000, #111)';
  expect((await measure(page, above('#000', '#fff', gradient))).notMeasured).toEqual([
    { selector: '#b', reason: expect.stringContaining('picture') },
  ]);
  expect((await measure(page, above('#ddd', '#111'))).failed).toEqual([
    expect.objectContaining({ selector: '#b', surface: 'rgb(255, 255, 255)' }),
  ]);
  expect(await measure(page, above('#222', '#111'))).toEqual({ failed: [], notMeasured: [] });
  // on the edge of the card it has two surfaces
  const corner = `<div style="margin-top:40px;position:relative;height:60px;background:#111">
    ${button('position:absolute;right:20px;top:-10px;height:20px;border:1px solid #777')}</div>`;
  expect(await measure(page, corner)).toEqual({
    failed: [],
    notMeasured: [{ selector: '#b', reason: expect.stringContaining('not the same') }],
  });
});

test('a control scrolled out of its box is looked at too, and the box stays where it was', async ({
  page,
}) => {
  const scrolled = (color: string) => `<div id="s" style="height:60px;overflow:auto">
    <div style="height:200px"></div>${bordered(color)}</div>`;
  expect(await measure(page, scrolled('#909090'))).toEqual({ failed: [], notMeasured: [] });
  expect(await failedOf(page, scrolled('#a0a0a0'))).toEqual(['#b']);
  expect(await page.evaluate(() => document.querySelector('#s')!.scrollTop)).toBe(0);
});
