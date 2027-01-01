import { useState } from 'react';

import type { Template } from '../shared/types';
import { listTemplates } from '../storage/templates';
import { CARD, LABEL, SECONDARY } from '../ui/styles';
import { useStored } from '../ui/useStored';

interface ApplyTemplateProps {
  apply: (template: Template) => Promise<number | null>;
}

function describe(matched: number | null): string {
  if (matched === null) return 'The template could not be applied.';
  if (matched === 0) return 'Nothing on this page matches that template.';
  return 'Template applied.';
}

/** Adds a template's changes to the current site. */
export function ApplyTemplate({ apply }: ApplyTemplateProps) {
  const templates = useStored(listTemplates);
  const [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  const template = templates?.find((item) => item.id === chosen) ?? templates?.[0];

  if (!templates || !template) return null;

  return (
    <div className={CARD}>
      <h2 className={`${LABEL} mb-2`}>Layout template</h2>
      <div className="flex gap-2">
        <select
          aria-label="Template"
          value={template.id}
          onChange={(event) => {
            setChosen(event.target.value);
            setMessage('');
          }}
          className="min-w-0 flex-1 cursor-pointer rounded-xl bg-slate-800 px-2 py-2 text-sm ring-1 ring-slate-700 ring-inset"
        >
          {templates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`${SECONDARY} px-4 py-2`}
          onClick={() => {
            void apply(template).then((matched) => {
              setMessage(describe(matched));
            });
          }}
        >
          Apply
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-slate-300">{message}</p>}
    </div>
  );
}
