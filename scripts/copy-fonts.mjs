// The fonts embedded in exported PDF files, with their licence (SIL OFL 1.1).
import { cpSync } from 'node:fs';

cpSync('fonts', 'dist/fonts', { recursive: true });
