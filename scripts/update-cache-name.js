'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SW_PATH = path.join(ROOT, 'sw.js');
const CACHE_PREFIX = 'jadwal-sholat-adhan-';
const TEXT_EXTENSIONS = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.md']);

const swContent = fs.readFileSync(SW_PATH, 'utf8');

const assetsMatch = swContent.match(/const\s+ASSETS\s*=\s*\[([\s\S]*?)\];/);
if (!assetsMatch) {
  console.error('Tidak dapat menemukan array ASSETS di sw.js');
  process.exit(1);
}

const assetEntries = [...assetsMatch[1].matchAll(/['"](\.\/[^'"]*)['"]/g)]
  .map((match) => match[1])
  .filter((entry) => entry !== './' && !entry.endsWith('/sw.js'))
  .sort();

const hash = crypto.createHash('sha256');
for (const entry of assetEntries) {
  const filePath = path.join(ROOT, entry);
  if (!fs.existsSync(filePath)) {
    console.error(`File aset tidak ditemukan: ${entry}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const data = TEXT_EXTENSIONS.has(ext)
    ? raw.toString('utf8').replace(/\r\n/g, '\n')
    : raw;

  hash.update(entry);
  hash.update('\0');
  hash.update(data);
  hash.update('\0');
}

const shortHash = hash.digest('hex').slice(0, 8);
const nextCacheName = `${CACHE_PREFIX}${shortHash}`;

const cacheNameRegex = /(const\s+CACHE_NAME\s*=\s*)(['"`])([^'"`]+)\2/;
const currentMatch = swContent.match(cacheNameRegex);
if (!currentMatch) {
  console.error('Tidak dapat menemukan CACHE_NAME di sw.js');
  process.exit(1);
}

if (currentMatch[3] === nextCacheName) {
  console.log(`CACHE_NAME sudah terbaru: ${nextCacheName}`);
  process.exit(0);
}

const updated = swContent.replace(cacheNameRegex, `$1'${nextCacheName}'`);
fs.writeFileSync(SW_PATH, updated, 'utf8');
console.log(`CACHE_NAME diperbarui: ${currentMatch[3]} -> ${nextCacheName}`);
