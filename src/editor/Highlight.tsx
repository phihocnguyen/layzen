import { useEffect, useState } from 'react';

interface HighlightProps {
  element: Element;
  variant: 'hover' | 'selected';
  /** Called if the page removes the element. */
  onRemoved: () => void;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** An outline drawn over a page element. The element itself is not modified. */
export function Highlight({ element, variant, onRemoved }: HighlightProps) {
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    let frame = 0;
    // Measured every frame, so the outline follows scrolling, animation and layout changes.
    function measure(): void {
      if (!element.isConnected) {
        onRemoved();
        return;
      }
      const { top, left, width, height } = element.getBoundingClientRect();
      setBox((previous) =>
        previous?.top === top &&
        previous.left === left &&
        previous.width === width &&
        previous.height === height
          ? previous
          : { top, left, width, height },
      );
      frame = requestAnimationFrame(measure);
    }
    frame = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [element, onRemoved]);

  return box && <div data-highlight={variant} className={`highlight ${variant}`} style={box} />;
}
