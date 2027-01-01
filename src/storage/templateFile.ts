// The file format for sharing templates. Files come from other people, so everything
// in them is checked, and only the known fields are kept.
import { isSafeDeclaration } from '../customization/declarations';
import type { StyleRule, Template } from '../shared/types';
import { isStyleRule } from './validate';

const FORMAT = 'layzen-templates';
export const MAX_FILE_BYTES = 200_000;
const MAX_TEMPLATES = 100;
const MAX_RULES = 500;

export function createTemplateFile(templates: readonly Template[]): string {
  const content = templates.map(({ name, rules }) => ({ name, rules }));
  return JSON.stringify({ format: FORMAT, version: 1, templates: content }, null, 2);
}

function isValidSelector(selector: string): boolean {
  if (selector.length > 1000) return false;
  try {
    document.createDocumentFragment().querySelector(selector);
    return true;
  } catch {
    return false;
  }
}

function readRule(value: unknown): StyleRule {
  if (!isStyleRule(value) || !isValidSelector(value.selector)) {
    throw new Error('It has an invalid rule.');
  }
  const declarations = Object.entries(value.declarations);
  if (!declarations.every(([property, item]) => isSafeDeclaration(property, item))) {
    throw new Error('It sets a style Layzen does not allow.');
  }
  return { selector: value.selector, declarations: Object.fromEntries(declarations) };
}

function readTemplate(value: unknown): Template {
  const { name, rules } = (value ?? {}) as { name?: unknown; rules?: unknown };
  if (typeof name !== 'string' || name.trim() === '' || name.length > 80) {
    throw new Error('A template has no usable name.');
  }
  if (!Array.isArray(rules) || rules.length > MAX_RULES) {
    throw new Error('A template has no usable rules.');
  }
  // Imported templates get new ids, so they never overwrite existing ones.
  return { id: crypto.randomUUID(), name: name.trim(), rules: rules.map(readRule) };
}

/** Throws with a readable reason if any part of the file is unacceptable. */
export function readTemplateFile(text: string): Template[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('It is not a JSON file.');
  }
  const { format, version, templates } = (data ?? {}) as Record<string, unknown>;
  if (format !== FORMAT || version !== 1 || !Array.isArray(templates)) {
    throw new Error('It is not a Layzen template file.');
  }
  if (templates.length > MAX_TEMPLATES) throw new Error('It has too many templates.');
  return templates.map(readTemplate);
}
