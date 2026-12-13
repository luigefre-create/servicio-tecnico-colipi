import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import { catalogImage } from './worker.mjs';

const source = new URL('./', import.meta.url);
const target = new URL('./.assets/', source);
const targetImages = new URL('img/', target);
const sourceImages = new URL('../img/', source);
const images = await readdir(sourceImages, { withFileTypes: true });

await rm(target, { recursive: true, force: true });
await mkdir(targetImages, { recursive: true });
await Promise.all([
  ...['index.html', 'panel.css', 'panel.js'].map(name => copyFile(new URL(name, source), new URL(name, target))),
  ...images.filter(entry => entry.isFile() && (entry.name === 'logo.png' || catalogImage.test(entry.name)))
    .map(({ name }) => copyFile(new URL(name, sourceImages), new URL(name, targetImages))),
]);
