import type { Template } from '../shared/types';
import { deleteTemplate, isBuiltIn, listTemplates } from '../storage/templates';
import { useStored } from '../ui/useStored';
import { BUTTON } from './styles';

function TemplateRow({ template }: { template: Template }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-lg bg-slate-900 p-3">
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
          className={BUTTON}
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

export function TemplatesSection() {
  const templates = useStored(listTemplates);

  return (
    <>
      <p className="mt-2 text-sm text-slate-300">
        Apply a template from the Layzen popup on any site. To make your own, choose Save as template
        next to a site.
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {templates?.map((template) => <TemplateRow key={template.id} template={template} />)}
      </ul>
    </>
  );
}
