import type { Settings, SiteProfile, StyleRule, Template } from '../shared/types';

// These check the shape of stored data only. Whether a selector or declaration
// is safe to apply to a page is decided where it is applied.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isSettings(value: unknown): value is Settings {
  return isRecord(value) && typeof value.enabled === 'boolean';
}

export function isStyleRule(value: unknown): value is StyleRule {
  return (
    isRecord(value) &&
    typeof value.selector === 'string' &&
    value.selector.trim() !== '' &&
    isRecord(value.declarations) &&
    Object.values(value.declarations).every((declaration) => typeof declaration === 'string')
  );
}

export function isSiteProfile(value: unknown): value is SiteProfile {
  return (
    isRecord(value) &&
    typeof value.hostname === 'string' &&
    value.hostname !== '' &&
    typeof value.enabled === 'boolean' &&
    Array.isArray(value.rules) &&
    value.rules.every(isStyleRule) &&
    Number.isFinite(value.updatedAt)
  );
}

export function isTemplate(value: unknown): value is Template {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id !== '' &&
    typeof value.name === 'string' &&
    value.name.trim() !== '' &&
    Array.isArray(value.rules) &&
    value.rules.every(isStyleRule)
  );
}
