// Runs in YouTube's own world, before its scripts, while banner removal is on.
import { installPruner } from './youtube';

const page = window as Window & typeof globalThis & { layzenYouTube?: boolean };

if (!page.layzenYouTube) {
  page.layzenYouTube = true;
  installPruner(page);
}
