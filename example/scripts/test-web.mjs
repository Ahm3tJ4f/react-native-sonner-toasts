// Uses a toast in a real browser. Run `yarn example build:web` first.
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST = path.resolve(import.meta.dirname, '../dist');
const ORIGIN = 'http://example.test';

const browser = await chromium.launch({
  channel: 'chrome',
  executablePath: process.env.CHROME_PATH,
});

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', (error) => {
    console.error(error);
    process.exitCode = 1;
  });

  await page.route(`${ORIGIN}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    const file = pathname === '/' ? 'index.html' : pathname;
    return route.fulfill({ path: path.join(DIST, file) });
  });
  await page.goto(ORIGIN);

  await page.getByText('git push output').click();
  const toast = page.getByText('Everything up-to-date');
  await toast.waitFor();

  // Swipe it away.
  const { x, y } = await toast.boundingBox();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 200, y, { steps: 10 });
  await page.mouse.up();
  await toast.waitFor({ state: 'detached' });
} finally {
  await browser.close();
}
