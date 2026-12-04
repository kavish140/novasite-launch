// Local production-build QA. Synthetic catalog only; all external traffic and submissions blocked.
import http from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequestHandler } from 'react-router';
import { chromium, expect } from '@playwright/test';
import * as build from '../dist/server/index.js';
const packages = {
  starter: { name: 'Starter', startingPrice: 1000000, advance: 500000, description: 'Single-page landing page or portfolio' },
  business: { name: 'Business', startingPrice: 1500000, advance: 750000, description: 'Multi-page business website' },
};
let pricing = { packages, available: true, enabled: false };
const routes = { ...build.routes };
routes.root = { ...routes.root, module: { ...routes.root.module, loader: () => ({ pricing }) } };
const handler = createRequestHandler({ ...build, routes }, 'production');
const root = resolve('dist/client');
const types = { '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET') { res.writeHead(405); res.end('Submissions disabled'); return; }
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/api/')) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ enabled: false, booking_url: null })); return; }
    const file = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (file.startsWith(root + sep)) {
      try { if ((await stat(file)).isFile()) { res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }); res.end(await readFile(file)); return; } } catch { /* route */ }
    }
    const response = await handler(new Request(`http://127.0.0.1:${server.address().port}${req.url}`), { cloudflare: { env: {} } });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) for await (const chunk of response.body) res.write(chunk);
    res.end();
  } catch (error) { console.error(error); res.writeHead(500); res.end('QA server error'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
const results = [], errors = [];
let submissions = 0;
await mkdir('test-results/website-cost-calculator', { recursive: true });
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/api/quotes') { submissions++; return route.abort(); }
    return route.continue();
  });
  const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + '/website-cost-calculator');
    await expect(page).toHaveTitle('Website Cost Calculator for Mumbai Businesses | SiteNova');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mumbai businesses');
    await expect(page.getByRole('heading', { name: 'Two Mumbai website budget examples' })).toBeVisible();
    await noOverflow();
    if ([390,1440].includes(width)) await page.screenshot({ path: `test-results/website-cost-calculator/calculator-${width}.png`, fullPage: true });
    for (const [tier, expected, budget] of [
      ['landing', 'From ₹10,000', 'Rs. 10,000 - 15,000'],
      ['business', 'From ₹15,000', 'Rs. 15,000 - 30,000'],
      ['large', 'Custom quote', 'Flexible / Custom'],
      ['ecom', 'Custom quote', 'Flexible / Custom'],
      ['webapp', 'Custom quote', 'Flexible / Custom'],
    ]) {
      await page.locator(`#tier-${tier}`).click();
      await expect(page.locator(`#tier-${tier}`)).toHaveAttribute('aria-pressed', 'true');
      const estimate = page.getByRole('complementary', { name: 'Your estimate' });
      await expect(estimate.locator('[aria-live]')).toHaveText(expected);
      await page.locator('#addon-multilang').click();
      await page.locator('#addon-cms').click();
      await page.getByRole('button', { name: 'Flexible (1+ months)', exact: true }).click();
      await noOverflow();
      // Exercise each of the two handoff actions, including the lower CTA.
      await page.getByRole('link', { name: 'Request a fixed quote', exact: true }).nth(tier === 'business' ? 1 : 0).click();
      await expect(page).toHaveURL(origin + '/quote');
      const form = page.locator('#website-quote-form');
      await expect(form.getByLabel('Project budget')).toHaveValue(budget);
      await expect(form.getByLabel('When do you want to launch?')).toHaveValue('Flexible (1+ months)');
      const requirements = form.getByLabel(/Anything else/);
      await expect(requirements).toHaveValue(new RegExp(`Starting estimate: ${expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
      await expect(requirements).toHaveValue(/Selected features: CMS \/ Blog, Multiple languages/);
      if (tier === 'business') await expect(requirements).toHaveValue(/Business package includes CMS integration/);
      await noOverflow();
      if (tier === 'business' && [390,1440].includes(width)) await page.screenshot({ path: `test-results/website-cost-calculator/quote-prefill-${width}.png`, fullPage: true });
      await page.reload();
      await expect(requirements).toHaveValue(/Multiple languages/);
      await form.getByLabel('Project budget').selectOption('Rs. 30,000+');
      await form.getByRole('button', { name: 'Continue', exact: true }).click();
      await expect(form.getByLabel('Your name', { exact: true })).toBeVisible();
      await noOverflow();
      await form.getByRole('button', { name: 'Back', exact: true }).click();
      await expect(form.getByLabel('Project budget')).toHaveValue('Rs. 30,000+');
      await expect(requirements).toHaveValue(/Multiple languages/);
      results.push({ width, tier, expected, budget, quotePrefill: true, refresh: true, contactStep: true });
      await page.goto(origin + '/website-cost-calculator');
    }
  }
  pricing = { packages: { ...packages, starter: { ...packages.starter, startingPrice: 1200055 }, business: { ...packages.business, startingPrice: 3500000 } }, available: true, enabled: false };
  await page.goto(origin + '/website-cost-calculator');
  await expect(page.locator('#tier-landing')).toContainText('₹12,000.55');
  await expect(page.getByRole('complementary').locator('[aria-live]')).toHaveText('From ₹35,000');
  await expect(page.getByRole('article').nth(1)).toContainText('starting estimate ₹35,000');
  await page.getByRole('link', { name: 'Request a fixed quote', exact: true }).first().click();
  await expect(page.getByLabel('Project budget')).toHaveValue('Rs. 30,000+');
  pricing = { packages, available: false, enabled: false };
  await page.goto(origin + '/website-cost-calculator');
  await expect(page.getByRole('main')).not.toContainText('₹');
  await page.locator('#addon-cms').click();
  await page.getByRole('link', { name: 'Request a fixed quote', exact: true }).first().click();
  await expect(page.getByLabel('Project budget')).toHaveValue('');
  await expect(page.getByLabel(/Anything else/)).toHaveValue(/Starting estimate: Custom quote/);
  for (const path of ['/services/ecommerce', '/services/web-applications']) {
    await page.goto(origin + path);
    await expect(page.getByText('Custom quote', { exact: true }).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/18,000|30,000|48,000|Estimated Setup Cost/);
  }
  expect(submissions).toBe(0);
  expect(errors).toEqual([]);
  console.log(JSON.stringify({ cases: results.length, dynamicPricing: true, unavailablePricing: true, servicePricing: true, submissions, pageErrors: errors }));
  await writeFile('test-results/website-cost-calculator/results.json', JSON.stringify({ results, submissions, errors }, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
