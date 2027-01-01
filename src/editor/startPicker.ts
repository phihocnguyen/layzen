export interface PickerHandlers {
  onHover: (element: Element | null) => void;
  onSelect: (element: Element) => void;
}

// Events that could make the page act on a click meant for the picker.
const SUPPRESSED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'auxclick'];

/**
 * Reports the page element under the pointer, and selects on click without
 * letting the page react. Events from `editorHost` pass through untouched.
 * Returns a function that removes every listener.
 */
export function startPicker(editorHost: Element, { onHover, onSelect }: PickerHandlers) {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };

  const pageElement = (event: Event): Element | null =>
    event.target instanceof Element && event.target !== editorHost ? event.target : null;

  function suppress(event: Event): void {
    if (!pageElement(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  SUPPRESSED.forEach((type) => {
    window.addEventListener(type, suppress, options);
  });
  window.addEventListener(
    'click',
    (event) => {
      const element = pageElement(event);
      if (!element) return;
      suppress(event);
      onSelect(element);
    },
    options,
  );
  window.addEventListener(
    'pointermove',
    (event) => {
      onHover(pageElement(event));
    },
    options,
  );
  // No related target means the pointer left the window.
  window.addEventListener(
    'pointerout',
    (event) => {
      if (!event.relatedTarget) onHover(null);
    },
    options,
  );

  return () => {
    controller.abort();
  };
}
