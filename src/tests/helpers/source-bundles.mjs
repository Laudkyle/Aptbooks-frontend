import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '../..');
const read = (relative) => fs.readFileSync(path.join(SRC, relative), 'utf8').replaceAll('\r\n', '\n');
const readDir = (relative, suffix) => fs.readdirSync(path.join(SRC, relative))
  .filter((name) => name.endsWith(suffix)).sort().map((name) => read(`${relative}/${name}`)).join('\n');
export const readEndpointSources = () => `${read('shared/api/endpoints.js')}\n${read('shared/api/query-string.js')}\n${readDir('shared/api/endpoints', '.endpoints.js')}`;
export const readRouteSources = () => `${read('app/routes/index.jsx')}\n${read('app/routes/route-elements.jsx')}\n${readDir('app/routes/modules', '.routes.jsx')}`;
