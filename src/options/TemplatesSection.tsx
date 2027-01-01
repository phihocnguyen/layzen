import { useState } from 'react';

import { createTemplateFile, MAX_FILE_BYTES, readTemplateFile } from '../storage/templateFile';
import type { Template } from '../shared/types';
import { deleteTemplate, isBuiltIn, listTemplates, saveTemplate } from '../storage/templates';
import { useStored } from '../ui/useStored';
import { CARD, DANGER, SECONDARY } from '../ui/styles';

function TemplateRow({ template }: { template: Template }) {
  return (
    <li className={`${CARD} flex items-center justify-between gap-4 p-4`}>
      <div className="min-w-0">
        <p className="truncate font-medium">{template.name}</p>
        <p className="text-xs text-slate-400">
          {isBuiltIn(template) ? 'Built in' : 'Yours'} · {template.rules.length}{' '}
          {template.rules.length === 1 ? 'rule' : 'rules'}
        </p>
      </div>
      {!isBuiltIn(template) && (
        <button
          type="button"
          className={`${DANGER} px-3 py-1.5`}
          aria-label={`Delete ${template.name}`}
          onClick={() => {
            if (window.confirm(`Delete the template “${template.name}”?`)) {
              void deleteTemplate(template.id);
            }
          }}
        >
          Delete
        </button>
      )}
    </li>
  );
}

function download(name: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Saves every template in the file, or none of them. Returns what to tell the user. */
async function importFile(file: File): Promise<string> {
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('The file is too large.');
    const templates = readTemplateFile(await file.text());
    await Promise.all(templates.map(saveTemplate));
    return `Imported ${String(templates.length)} ${templates.length === 1 ? 'template' : 'templates'}.`;
  } catch (error) {
    return `Nothing was imported. ${error instanceof Error ? error.message : ''}`;
  }
}

export function TemplatesSection() {
  const templates = useStored(listTemplates);
  const [message, setMessage] = useState('');
  const own = templates?.filter((template) => !isBuiltIn(template)) ?? [];

  return (
    <>
      <p className="mt-2 text-sm text-slate-300">
        Apply a template from the Layzen popup on any site. To make your own, choose Save as template
        next to a site.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={`${SECONDARY} px-3 py-1.5`}
          disabled={own.length === 0}
          onClick={() => {
            download('layzen-templates.json', createTemplateFile(own));
          }}
        >
          Export my templates
        </button>
        <label className="text-sm text-slate-300 file:*:mr-3 file:*:cursor-pointer file:*:rounded-xl file:*:border-0 file:*:bg-slate-700 file:*:px-3 file:*:py-1.5 file:*:text-sm file:*:font-medium file:*:text-slate-100">
          Import{' '}
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              const input = event.target;
              const file = input.files?.[0];
              if (!file) return;
              void importFile(file).then((result) => {
                setMessage(result);
                // Lets the same file be chosen again.
                input.value = '';
              });
            }}
          />
        </label>
      </div>
      {message && (
        <p role="status" className="mt-2 text-sm text-slate-300">
          {message}
        </p>
      )}
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {templates?.map((template) => <TemplateRow key={template.id} template={template} />)}
      </ul>
    </>
  );
}
