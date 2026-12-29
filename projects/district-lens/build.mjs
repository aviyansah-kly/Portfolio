import { readFile, writeFile, mkdir, cp, rm, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { districts, amenities } from './public/data.js';

const root = dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const read = file => readFile(file, 'utf8');
const config = JSON.parse(await read('wrangler.json'));
const pkg = JSON.parse(await read('package.json'));
if (config.name !== 'district-lens' || config.assets.directory !== './dist' ||
    pkg.name !== config.name || pkg.scripts.deploy !== 'npm run build && wrangler deploy --config ./wrangler.json --name district-lens' ||
    !root.endsWith('/projects/district-lens') || await realpath('public') !== resolve(root, 'public')) {
  throw new Error('Expected the isolated District Lens package and ./dist assets');
}
await rm('dist', { force:true, recursive:true });
await mkdir('dist');
await cp('public','dist',{recursive:true});
const parts = Object.fromEntries(await Promise.all(['head','brand','guide','footer','symbols'].map(async part =>
  [part, (await read('partials/'+part+'.html')).trim()])));
const [a,b] = districts;
Object.assign(parts, {
  aTime:a.minutes, bTime:b.minutes, aCount:amenities(a), bCount:amenities(b),
  aCommerce:a.land[1], bCommerce:b.land[1], countDiff:amenities(b)-amenities(a), timeDiff:b.minutes-a.minutes
});
for (const page of ['index.html','demo/index.html']) {
  const source = await read(page);
  const output = source.replace(/{{(\w+)}}/g, (_,key) => {
    if (!(key in parts)) throw Error('Unknown field '+key);
    return parts[key];
  });
  await mkdir(dirname('dist/'+page), {recursive:true});
  await writeFile('dist/'+page, page === 'index.html' ? output.replace('#f6f5ef','#060b21') : output);
}
console.log('Verified district-lens • '+resolve('dist')+' • / and /demo/');
