const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '../..');
function read(relative) { return fs.readFileSync(path.join(SRC, relative), 'utf8'); }
function readDir(relative, suffix) {
  const dir = path.join(SRC, relative);
  return fs.readdirSync(dir).filter((name) => name.endsWith(suffix)).sort().map((name) => read(`${relative}/${name}`)).join('\n');
}
function readEndpointSources() { return `${read('shared/api/endpoints.js')}\n${read('shared/api/query-string.js')}\n${readDir('shared/api/endpoints', '.endpoints.js')}`; }
function readRouteSources() { return `${read('app/routes/index.jsx')}\n${read('app/routes/route-elements.jsx')}\n${readDir('app/routes/modules', '.routes.jsx')}`; }
module.exports = { readEndpointSources, readRouteSources };
