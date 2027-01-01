import { useCallback, useEffect, useMemo, useState } from 'react';

import { generateSelector } from '../customization/selector';
import { describeElement } from './describeElement';
import { Highlight } from './Highlight';
import { startPicker } from './startPicker';
import { Toolbar } from './Toolbar';

interface EditorAppProps {
  /** The element hosting the editor, which the picker must not select. */
  host: Element;
  onClose: () => void;
}

export function EditorApp({ host, onClose }: EditorAppProps) {
  const [hovered, setHovered] = useState<Element | null>(null);
  const [selected, setSelected] = useState<Element | null>(null);
  const clearHovered = useCallback(() => {
    setHovered(null);
  }, []);
  const clearSelected = useCallback(() => {
    setSelected(null);
  }, []);
  const selector = useMemo(() => selected && generateSelector(selected), [selected]);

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
      <Toolbar
        selection={selected && describeElement(selected)}
        selector={selector}
        onClearSelection={clearSelected}
        onClose={onClose}
      />
    </>
  );
}
