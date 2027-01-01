import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import pkg from '../package.json';
import manifest from '../public/manifest.json';

describe('manifest', () => {
  it('targets Manifest V3', () => {
    expect(manifest.manifest_version).toBe(3);
  });

  it('suggests a shortcut for Cinema Mode', () => {
    expect(manifest.commands['toggle-cinema'].suggested_key.default).toBe('Alt+Shift+C');
  });

  it('has the same version as package.json', () => {
    expect(manifest.version).toBe(pkg.version);
  });

  it('requests only the permissions it uses', () => {
    expect(manifest.permissions).toEqual([
      'activeTab',
      'declarativeNetRequest',
      'offscreen',
      'scripting',
      'storage',
      'tabCapture',
    ]);
    // Site access is asked for one site at a time.
    expect(manifest).not.toHaveProperty('host_permissions');
    expect(manifest.optional_host_permissions).toEqual(['*://*/*']);
  });

  it('explains every permission in the documentation', () => {
    const documented = readFileSync('docs/PERMISSIONS.md', 'utf8');
    for (const permission of [...manifest.permissions, ...manifest.optional_host_permissions]) {
      expect(documented).toContain(`\`${permission}\``);
    }
  });

  it('keeps the description within the store limit', () => {
    expect(manifest.description.length).toBeLessThanOrEqual(132);
  });

  it('references icons that exist', () => {
    for (const path of Object.values(manifest.icons)) {
      expect(existsSync(`public/${path}`), path).toBe(true);
    }
  });
});
