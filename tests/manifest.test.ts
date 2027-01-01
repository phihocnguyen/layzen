import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import pkg from '../package.json';
import manifest from '../public/manifest.json';

describe('manifest', () => {
  it('targets Manifest V3', () => {
    expect(manifest.manifest_version).toBe(3);
  });

  it('has the same version as package.json', () => {
    expect(manifest.version).toBe(pkg.version);
  });

  it('requests no permissions yet', () => {
    expect(manifest).not.toHaveProperty('permissions');
    expect(manifest).not.toHaveProperty('host_permissions');
  });

  it('references icons that exist', () => {
    for (const path of Object.values(manifest.icons)) {
      expect(existsSync(`public/${path}`), path).toBe(true);
    }
  });
});
