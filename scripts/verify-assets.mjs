import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('code/public/assets');
const inventoryPath = path.resolve('documentation/asset-inventory.json');
const inventory = JSON.parse(await readFile(inventoryPath, 'utf8'));
const known = new Set(inventory.assets.map((asset) => asset.path));
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(target);
    else files.push(path.relative(path.resolve('.'), target).replaceAll(path.sep, '/'));
  }
}

await walk(root);
const missing = files.filter((file) => !known.has(file));
const stale = [...known].filter((file) => !files.includes(file));
if (missing.length || stale.length) {
  console.error(JSON.stringify({ untrackedAssets: missing, missingFiles: stale }, null, 2));
  process.exitCode = 1;
} else {
  console.log(`Asset inventory valid: ${files.length} file(s).`);
}
