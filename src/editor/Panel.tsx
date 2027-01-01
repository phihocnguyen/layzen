import { useState, type SyntheticEvent } from 'react';

import { hidden, moved, resized } from '../customization/operations';
import { toHexColor, toOffset } from './values';

interface PanelProps {
  element: Element;
  /** What has been changed on this element so far. */
  declarations: Readonly<Record<string, string>>;
  onSet: (declarations: Record<string, string>) => void;
  onUnset: (property: string) => void;
  onReset: () => void;
}

const STEP = 10;
const BUTTON =
  'cursor-pointer rounded-md bg-white/10 px-2 py-1 font-medium hover:bg-indigo-500';
const NUMBER = 'w-16 rounded-md border border-white/10 bg-slate-900 px-2 py-1';
const ROW = 'flex items-center justify-between gap-2';
const MOVES = [
  { label: 'Move left', symbol: '←', x: -STEP, y: 0 },
  { label: 'Move up', symbol: '↑', x: 0, y: -STEP },
  { label: 'Move down', symbol: '↓', x: 0, y: STEP },
  { label: 'Move right', symbol: '→', x: STEP, y: 0 },
];

/** Controls for the selected element. Give it a `key` so each element starts fresh. */
export function Panel({ element, declarations, onSet, onUnset, onReset }: PanelProps) {
  const [initial] = useState(() => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      width: String(Math.round(box.width)),
      height: String(Math.round(box.height)),
      fontSize: String(Math.round(parseFloat(style.fontSize) || 16)),
      color: toHexColor(style.color, '#000000'),
      background: toHexColor(style.backgroundColor, '#ffffff'),
      inline: style.display === 'inline',
    };
  });
  const [width, setWidth] = useState(initial.width);
  const [height, setHeight] = useState(initial.height);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const isHidden = declarations.display === 'none';
  const offset = toOffset(declarations.translate);

  function applySize(event: SyntheticEvent): void {
    event.preventDefault();
    onSet(resized(Number(width), Number(height)));
  }

  function applyFontSize(event: SyntheticEvent): void {
    event.preventDefault();
    onSet({ 'font-size': `${fontSize}px` });
  }

  return (
    <section aria-label="Element settings" className="flex flex-col gap-3">
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          if (isHidden) onUnset('display');
          else onSet(hidden());
        }}
      >
        {isHidden ? 'Show' : 'Hide'}
      </button>

      {initial.inline && (
        <p className="text-slate-400">
          This element flows with text, so size and position changes may have no effect.
        </p>
      )}

      <form onSubmit={applySize} className={ROW}>
        <label>
          Width{' '}
          <input
            type="number"
            min={0}
            max={10000}
            required
            value={width}
            onChange={(event) => {
              setWidth(event.target.value);
            }}
            className={NUMBER}
          />
        </label>
        <label>
          Height{' '}
          <input
            type="number"
            min={0}
            max={10000}
            required
            value={height}
            onChange={(event) => {
              setHeight(event.target.value);
            }}
            className={NUMBER}
          />
        </label>
        <button type="submit" aria-label="Apply size" className={BUTTON}>
          Set
        </button>
      </form>

      <div className={ROW}>
        <span>
          Position {offset.x}, {offset.y}
        </span>
        <span className="flex gap-1">
          {MOVES.map((move) => (
            <button
              key={move.label}
              type="button"
              aria-label={move.label}
              className={BUTTON}
              onClick={() => {
                onSet(moved(offset.x + move.x, offset.y + move.y));
              }}
            >
              {move.symbol}
            </button>
          ))}
        </span>
      </div>

      <label className={ROW}>
        Text color
        <input
          type="color"
          defaultValue={initial.color}
          onChange={(event) => {
            onSet({ color: event.target.value });
          }}
        />
      </label>
      <label className={ROW}>
        Background color
        <input
          type="color"
          defaultValue={initial.background}
          onChange={(event) => {
            onSet({ 'background-color': event.target.value });
          }}
        />
      </label>

      <form onSubmit={applyFontSize} className={ROW}>
        <label>
          Font size{' '}
          <input
            type="number"
            min={8}
            max={200}
            required
            value={fontSize}
            onChange={(event) => {
              setFontSize(event.target.value);
            }}
            className={NUMBER}
          />
        </label>
        <button type="submit" aria-label="Apply font size" className={BUTTON}>
          Set
        </button>
      </form>

      <button
        type="button"
        className={`${BUTTON} disabled:cursor-default disabled:opacity-40`}
        disabled={Object.keys(declarations).length === 0}
        onClick={onReset}
      >
        Reset element
      </button>
    </section>
  );
}
