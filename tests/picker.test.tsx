// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { describeElement } from '../src/editor/describeElement';
import { startPicker } from '../src/editor/startPicker';

const handlers = { onHover: vi.fn(), onSelect: vi.fn() };
let host: HTMLElement;
let button: HTMLElement;
let stop: () => void;
const pageListener = vi.fn();

const send = (target: EventTarget, type: string, init: MouseEventInit = {}) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div><button>Buy</button>';
  host = document.getElementById('host') as HTMLElement;
  button = document.querySelector('button') as HTMLElement;
  button.addEventListener('click', pageListener);
  button.addEventListener('mousedown', pageListener);
  stop = startPicker(host, handlers);
});

afterEach(() => {
  stop();
  vi.resetAllMocks();
});

describe('startPicker', () => {
  it('selects on click without letting the page react', () => {
    expect(send(button, 'mousedown').defaultPrevented).toBe(true);
    expect(send(button, 'click').defaultPrevented).toBe(true);

    expect(handlers.onSelect).toHaveBeenCalledExactlyOnceWith(button);
    expect(pageListener).not.toHaveBeenCalled();
  });

  it('reports the hovered element, and nothing once the pointer leaves', () => {
    send(button, 'pointermove');
    expect(handlers.onHover).toHaveBeenLastCalledWith(button);

    send(button, 'pointerout', { relatedTarget: null });
    expect(handlers.onHover).toHaveBeenLastCalledWith(null);
  });

  it('leaves events from the editor alone', () => {
    expect(send(host, 'click').defaultPrevented).toBe(false);
    send(host, 'pointermove');

    expect(handlers.onSelect).not.toHaveBeenCalled();
    expect(handlers.onHover).toHaveBeenLastCalledWith(null);
  });

  it('gives the page its events back when stopped', () => {
    stop();

    expect(send(button, 'click').defaultPrevented).toBe(false);
    expect(pageListener).toHaveBeenCalledOnce();
    expect(handlers.onSelect).not.toHaveBeenCalled();
  });
});

describe('describeElement', () => {
  const describeHtml = (html: string) => {
    document.body.innerHTML = html;
    return describeElement(document.body.firstElementChild as Element);
  };

  it('names the tag, id and first two classes', () => {
    expect(describeHtml('<a id="home" class="nav link extra"></a>')).toBe('a#home.nav.link');
  });

  it('shortens long names', () => {
    expect(describeHtml(`<p id="${'x'.repeat(80)}"></p>`)).toHaveLength(48);
  });
});
