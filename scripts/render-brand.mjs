import { readFile, copyFile, stat } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const source = new URL('../public/brand/logo.svg', import.meta.url);
const app = new URL('../public/brand/logo.png', import.meta.url);
const portal = new URL('../submission-assets/project-logo.png', import.meta.url);
const browser = await chromium.launch({ channel: process.env.EPOCHLATCH_SYSTEM_CHROME === '1' ? 'chrome' : undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  await page.setContent('<style>html,body{margin:0} svg{display:block;width:1024px;height:1024px}</style>' + await readFile(source, 'utf8'));
  await page.screenshot({ path: app.pathname, omitBackground: true });
  await copyFile(app, portal);
  const result = await readFile(portal);
  const dimensions = [result.readUInt32BE(16), result.readUInt32BE(20)];
  const size = (await stat(portal)).size;
  if (result.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
    !dimensions.every(value => value === 1024) || size > 2_000_000) throw new Error('Invalid portal image');
  console.log(`PNG ${dimensions.join(' × ')}, ${size} bytes`);
} finally {
  await browser.close();
}
