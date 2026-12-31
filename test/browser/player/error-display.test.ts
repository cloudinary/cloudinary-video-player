import '../../../src/shell/shell.css';
import type { UIElement } from '@videojs/html';
import { sourceText, titleText } from '@videojs/html/i18n/text/errors';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LIVE_NOT_STARTED_ERROR, NOT_READY_ERROR, mapCloudinaryError } from '../../../src/core/errors.ts';
import type { PlayerErrorData } from '../../../src/core/events.ts';
import { createErrorDisplay } from '../../../src/player/error-display.ts';

const cloudinary = (errorHeader: string, statusCode: number, publicId = 'sample'): PlayerErrorData =>
  mapCloudinaryError({ errorHeader, statusCode, publicId, cloudName: 'demo' });

let container: HTMLElement;

// The template's <media-container> classes, so the skin and error display CSS apply
const mount = (width: number, height: number): HTMLElement => {
  const element = document.createElement('div');
  element.className = 'media-skin media-container media-video';
  element.dataset.theme = 'compat';
  element.dataset.preset = 'video';
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  element.append(document.createElement('media-controls'));
  document.body.append(element);
  return element;
};

const root = (): HTMLElement => container.querySelector('.cld-error-display') as HTMLElement;
const popup = (): HTMLElement | null => container.querySelector('[role="alert"]');
const message = (): string | null | undefined => container.querySelector('.cld-error-display-message')?.textContent;
const controlsDisplay = (): string => getComputedStyle(container.querySelector('media-controls') as Element).display;

beforeEach(() => {
  container = mount(640, 360);
});

afterEach(() => {
  container.remove();
});

describe('error display', () => {
  it('starts hidden and leaves the controls alone', () => {
    createErrorDisplay(container);
    expect(getComputedStyle(root()).display).toBe('none');
    expect(controlsDisplay()).toBe('contents');
  });

  it.each([
    ['missing', cloudinary('Resource not found - sample', 404)],
    ['processing', cloudinary('', 423)],
    ['unauthorized', cloudinary('Unauthenticated access', 401)],
    ['private', cloudinary('Private resource', 403)],
    ['rate-limited', cloudinary('Rate limit exceeded', 420)],
    ['live not started', LIVE_NOT_STARTED_ERROR],
    ['not ready', NOT_READY_ERROR],
  ])('shows the %s message as written, as an alert', async (_name, error) => {
    createErrorDisplay(container).show(error);
    await expect.poll(message).toBe(error.message);
    expect(getComputedStyle(popup() as HTMLElement).display).toBe('grid');
    expect(popup()?.querySelector('.media-dialog-title')?.textContent).toBe(titleText.text);
  });

  it('centers the title, with the info icon before it, and the message on one line (v4)', async () => {
    createErrorDisplay(container).show(cloudinary('Resource not found', 404, 'cld-vp-example-no-such-asset'));
    await expect.poll(message).toContain('cld-vp-example-no-such-asset');
    const box = (selector: string): DOMRect => ((popup() as HTMLElement).querySelector(selector) as HTMLElement).getBoundingClientRect();
    const center = (rect: DOMRect): number => Math.round(rect.left + rect.width / 2);
    const icon = box('.cld-error-display-icon');
    expect([icon.width > 0, icon.right <= box('.media-dialog-title').right]).toEqual([true, true]);
    // After the open animation (scale)
    await expect.poll(() => center(box('.media-dialog-title'))).toBe(center(container.getBoundingClientRect()));
    expect(getComputedStyle(popup()?.querySelector('.cld-error-display-message') as Element).textAlign).toBe('center');
    // One line at 640 px
    expect(box('.cld-error-display-message').height).toBeLessThan(24);
  });

  it('shows the Video.js text for a media error code, not the browser diagnostic', async () => {
    createErrorDisplay(container).show({ code: MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED, message: 'MEDIA_ELEMENT_ERROR: Format error' });
    await expect.poll(message).toBe(sourceText.text);
  });

  it('renders markup in a public ID as text', async () => {
    const error = cloudinary('Resource not found', 404, '<img src=x onerror="window.injected=true">');
    createErrorDisplay(container).show(error);
    await expect.poll(message).toBe(error.message);
    expect(root().querySelector('img')).toBeNull();
  });

  it('replaces the message, hides, and stops after dispose', async () => {
    const display = createErrorDisplay(container);
    display.show(LIVE_NOT_STARTED_ERROR);
    await expect.poll(message).toBe(LIVE_NOT_STARTED_ERROR.message);
    display.show(NOT_READY_ERROR);
    await expect.poll(message).toBe(NOT_READY_ERROR.message);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(1);

    // The same error again (media and engine both fire it) keeps the alert node: no second announcement
    const alert = popup();
    display.show({ ...NOT_READY_ERROR });
    await (root() as UIElement).updateComplete;
    expect(popup()).toBe(alert);

    display.hide();
    await expect.poll(() => getComputedStyle(root()).display).toBe('none');
    display.hide();
    await expect.poll(() => getComputedStyle(root()).display).toBe('none');

    display.dispose();
    expect(container.querySelector('.cld-error-display')).toBeNull();
    expect(() => display.show(NOT_READY_ERROR)).not.toThrow();
  });

  it('removes the covered controls while shown, as v4 did', async () => {
    const display = createErrorDisplay(container);
    display.show(NOT_READY_ERROR);
    await expect.poll(controlsDisplay).toBe('none');
    display.hide();
    await expect.poll(controlsDisplay).toBe('contents');
  });

  it('takes the focus of a control to the container, and gives it back when the error clears', async () => {
    container.tabIndex = 0;
    const button = (container.querySelector('media-controls') as HTMLElement).appendChild(document.createElement('button'));
    const display = createErrorDisplay(container);
    button.focus();
    display.show(NOT_READY_ERROR);
    await expect.poll(controlsDisplay).toBe('none');
    expect(document.activeElement).toBe(container);
    display.hide();
    await expect.poll(controlsDisplay).toBe('contents');
    expect(document.activeElement).toBe(button);

    // Not when the viewer moved on, and never from the page
    const outside = document.body.appendChild(document.createElement('button'));
    display.show(NOT_READY_ERROR);
    await expect.poll(controlsDisplay).toBe('none');
    outside.focus();
    display.hide();
    await expect.poll(controlsDisplay).toBe('contents');
    expect(document.activeElement).toBe(outside);
    display.show(NOT_READY_ERROR);
    await expect.poll(controlsDisplay).toBe('none');
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('wraps a long public ID inside a small player', async () => {
    container.remove();
    container = mount(160, 90);
    createErrorDisplay(container).show(cloudinary('Resource not found', 404, 'a'.repeat(120)));
    await expect.poll(message).toContain('a'.repeat(120));
    const box = popup() as HTMLElement;
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    const inner = box.getBoundingClientRect();
    const outer = container.getBoundingClientRect();
    expect(inner.left).toBeGreaterThanOrEqual(outer.left);
    expect(inner.right).toBeLessThanOrEqual(outer.right);
    expect(inner.top).toBeGreaterThanOrEqual(outer.top);
    expect(inner.bottom).toBeLessThanOrEqual(outer.bottom);
  });
});

describe('the player box', () => {
  it('[qa:VIDEO-21423/docs-custom-cld-errors risk:high] an error before metadata keeps a 16:9 box', async () => {
    const page = document.body.appendChild(document.createElement('div'));
    page.style.width = '640px';
    const player = page.appendChild(document.createElement('div'));
    player.className = 'cld-video-player';
    const skin = player.appendChild(container);
    skin.style.width = skin.style.height = '100%';
    createErrorDisplay(skin).show(NOT_READY_ERROR);
    await expect.poll(message).toBe(NOT_READY_ERROR.message);
    expect(player.getBoundingClientRect()).toMatchObject({ width: 640, height: 360 });
    page.remove();
  });
});
