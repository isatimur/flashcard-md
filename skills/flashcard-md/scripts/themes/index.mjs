// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import indexCard from './index-card.mjs';
import tagged from './tagged.mjs';
import kanso from './kanso.mjs';
import chalk from './chalk.mjs';
import picture from './picture.mjs';

export const THEMES = Object.fromEntries([indexCard, tagged, kanso, chalk, picture].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'index';
