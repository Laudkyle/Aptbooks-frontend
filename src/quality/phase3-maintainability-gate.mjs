import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..');
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8');
const baseline = JSON.parse(read('quality/phase3-debt-baseline.json'));

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs));
    else out.push(abs);
  }
  return out;
}

function relativeImportTarget(file, specifier) {
  if (!specifier.startsWith('.')) return null;
  const absolute = path.resolve(path.dirname(file), specifier);
  try { return path.relative(SRC, absolute).replaceAll('\\', '/'); }
  catch (_) { return null; }
}

function crossFeatureImports() {
  const result = {};
  const root = path.join(SRC, 'features');
  for (const file of walk(root).filter((x) => /\.(?:js|jsx|mjs)$/.test(x))) {
    const rel = path.relative(SRC, file).replaceAll('\\', '/');
    const sourceDomain = rel.split('/')[1];
    const specs = [];
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const target = relativeImportTarget(file, match[1]);
      if (!target) continue;
      const parts = target.split('/');
      if (parts[0] === 'features' && parts[1] && parts[1] !== sourceDomain) specs.push(match[1]);
    }
    if (specs.length) result[rel] = [...new Set(specs)].sort();
  }
  return result;
}

export function runPhase3MaintainabilityGate() {
  const errors = [];
  const routeRoot = read('app/routes/index.jsx');
  if (routeRoot.trimEnd().split(/\r?\n/).length > 200) errors.push('app/routes/index.jsx must remain <= 200 lines');
  const routeDir = path.join(SRC, 'app/routes/modules');
  const routeModules = walk(routeDir).filter((x) => x.endsWith('.routes.jsx'));
  if (routeModules.length < 12) errors.push(`expected bounded route modules; found ${routeModules.length}`);
  for (const file of routeModules) {
    const lines = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/).length;
    if (lines > 500) errors.push(`${path.relative(SRC, file)} exceeds 500-line route-module ceiling`);
    const source = fs.readFileSync(file, 'utf8');
    if (/from\s+['"][^'"]*features\//.test(source)) errors.push(`${path.relative(SRC, file)} must import pages through lazy-pages.jsx`);
  }

  const endpointRoot = read('shared/api/endpoints.js');
  if (endpointRoot.trimEnd().split(/\r?\n/).length > 80) errors.push('shared/api/endpoints.js must remain a small endpoint composition root');
  const endpointDir = path.join(SRC, 'shared/api/endpoints');
  const endpointModules = walk(endpointDir).filter((x) => x.endsWith('.endpoints.js'));
  if (endpointModules.length < 10) errors.push(`expected domain endpoint modules; found ${endpointModules.length}`);
  for (const file of endpointModules) {
    const lines = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/).length;
    if (lines > 350) errors.push(`${path.relative(SRC, file)} exceeds 350-line endpoint-module ceiling`);
  }

  for (const file of walk(SRC).filter((x) => /\.(?:js|jsx|mjs|cjs)$/.test(x))) {
    const rel = path.relative(SRC, file).replaceAll('\\', '/');
    if (rel.startsWith('tests/') || rel.startsWith('quality/')) continue;
    const lines = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/).length;
    if (lines <= 700) continue;
    const max = baseline.legacyLargeFiles[rel];
    if (!max) errors.push(`${rel}: new frontend runtime file has ${lines} lines; new modules must stay <= 700 lines`);
    else if (lines > max) errors.push(`${rel}: legacy page/module grew to ${lines}; Phase 3 debt budget is ${max}`);
  }

  const currentCross = crossFeatureImports();
  for (const [file, specs] of Object.entries(currentCross)) {
    const allowed = new Set(baseline.crossFeatureImports[file] || []);
    for (const spec of specs) if (!allowed.has(spec)) errors.push(`${file}: new cross-feature dependency ${spec}`);
  }

  for (const required of ['types/domain.d.ts', 'types/api.d.ts', 'types/accounting.d.ts', 'tsconfig.phase3.json']) {
    if (!fs.existsSync(path.join(SRC, required))) errors.push(`${required}: missing Phase 3 type foundation`);
  }
  const tsconfig = JSON.parse(read('tsconfig.phase3.json'));
  if (tsconfig.compilerOptions?.strict !== true || tsconfig.compilerOptions?.noEmit !== true) {
    errors.push('tsconfig.phase3.json must keep strict=true and noEmit=true');
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = runPhase3MaintainabilityGate();
  if (errors.length) {
    console.error(`Phase 3 maintainability gate failed (${errors.length}):`);
    errors.forEach((error) => console.error(` - ${error}`));
    process.exitCode = 1;
  } else {
    console.log('Phase 3 maintainability gate passed.');
  }
}
