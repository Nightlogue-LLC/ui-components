import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const output = resolve(process.argv[2] ?? 'storybook-static');
const headers = '/*\n  X-Robots-Tag: noindex, nofollow\n';
const maxAssetBytes = 25 * 1024 * 1024;
const maxAssets = 20_000;

for (const filename of ['index.html', 'iframe.html', 'index.json']) {
  if (!(await readFile(join(output, filename))).length)
    throw new Error(`Missing or empty Storybook output: ${filename}`);
}
const index = JSON.parse(await readFile(join(output, 'index.json'), 'utf8'));
if (!index.entries || Object.keys(index.entries).length === 0)
  throw new Error('Storybook index has no entries');

let count = 0;
let largest = 0;
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
    } else if (entry.isFile()) {
      const { size } = await stat(path);
      if (size > maxAssetBytes) throw new Error(`Asset exceeds 25 MiB: ${path}`);
      if (path !== join(output, '_headers')) count++;
      largest = Math.max(largest, size);
    } else {
      throw new Error(`Only regular files and directories are allowed: ${path}`);
    }
  }
}
await walk(output);
if (count > maxAssets) throw new Error(`Asset count exceeds ${maxAssets}`);

const headerPath = join(output, '_headers');
try {
  await writeFile(headerPath, headers, { encoding: 'utf8', flag: 'wx' });
} catch (error) {
  if (error.code !== 'EEXIST' || (await readFile(headerPath, 'utf8')) !== headers) throw error;
}
console.log(`Storybook package verified: ${count} assets, largest ${largest} bytes.`);
