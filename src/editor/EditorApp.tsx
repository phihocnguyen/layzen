import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { generateSelector } from '../customization/selector';
import { describeElement } from './describeElement';
import { Highlight } from './Highlight';
import { Panel } from './Panel';
import type { Session } from './session';
import { startPicker } from './startPicker';
import { Toolbar } from './Toolbar';

interface EditorAppProps {
  /** The element hosting the editor, which the picker must not select. */
  host: Element;
  session: Session;
  onClose: () => void;
}

export function EditorApp({ host, session, onClose }: EditorAppProps) {
  const [hovered, setHovered] = useState<Element | null>(null);
  const [selected, setSelected] = useState<Element | null>(null);
  const clearHovered = useCallback(() => {
    setHovered(null);
  }, []);
  const clearSelected = useCallback(() => {
    setSelected(null);
  }, []);
  const selector = useMemo(() => selected && generateSelector(selected), [selected]);
  const rules = useSyncExternalStore(session.subscribe, session.getRules);
  // The selector of the element whose last change was refused.
  const [refused, setRefused] = useState<string | null>(null);

  function report(rejected: string[]): void {
    setRefused(rejected.length > 0 ? selector : null);
  }

  useEffect(() => startPicker(host, { onHover: setHovered, onSelect: setSelected }), [host]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (selected) clearSelected();
      else onClose();
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [selected, clearSelected, onClose]);

  return (
    <>
      {selected && <Highlight element={selected} variant="selected" onRemoved={clearSelected} />}
      {hovered && hovered !== selected && (
        <Highlight element={hovered} variant="hover" onRemoved={clearHovered} />
      )}
      <div className="ui flex flex-col items-end gap-2">
        <Toolbar
          selection={selected && describeElement(selected)}
          selector={selector}
          onClearSelection={clearSelected}
          onClose={onClose}
        />
        {selected && (
          <div className="panel w-80 overflow-auto rounded-lg bg-slate-950 p-3 font-sans text-sm leading-5 text-slate-100">
            {selector ? (
              <Panel
                key={selector}
                element={selected}
                declarations={rules.find((rule) => rule.selector === selector)?.declarations ?? {}}
                onSet={(declarations) => {
                  report(session.set(selector, declarations));
                }}
                onUnset={(property) => {
                  report(session.unset(selector, property));
                }}
              />
            ) : (
              <p>This element can’t be customized.</p>
            )}
            {refused && refused === selector && (
              <p role="alert" className="mt-2 text-amber-400">
                Layzen can’t make that change to this element.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
