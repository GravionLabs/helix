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
