import { mkdirSync } from 'node:fs';
import { checkLayout } from './layout.mjs';
import { chromium, expect } from '@playwright/test';

import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { randomUUID } from 'node:crypto';
const host = '127.0.0.1';
async function port() {
  const server = createServer().listen(0, host);
  await once(server, 'listening');
  const n = server.address().port;
  server.close();
  return n;
}
const apiPort = await port(),
  uiPort = await port();
mkdirSync('test-results', { recursive: true });
const file = resolve('test-results', randomUUID(), 'warehouse-demo.db');
mkdirSync(resolve(file, '..'), { recursive: true });
console.log(file);
const url = 'http://' + host + ':' + uiPort;
function start() {
  return spawn(
    'dotnet',
    [
      '../Warehouse.Api/bin/Debug/net10.0/Warehouse.Api.dll',
      '--urls',
      'http://' + host + ':' + apiPort,
      '--ConnectionStrings:WarehouseDb',
      'Data Source=' + file,
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        ASPNETCORE_ENVIRONMENT: 'Development',
        Logging__LogLevel__Default: 'Warning',
        Logging__EventLog__LogLevel__Default: 'None',
      },
    },
  );
}
let api = start(),
  browser;
const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], {
  env: { ...process.env, PORT: String(uiPort), API_PORT: String(apiPort) },
  stdio: 'inherit',
});
const rows = async (path) => (await fetch(url + '/api/' + path)).json();
async function ready() {
  for (let i = 0; i < 80; i++) {
    await delay(150);
    if (api.exitCode !== null || server.exitCode !== null) throw Error('server failed');
    try {
      if (Array.isArray(await rows('items'))) return;
    } catch {}
  }
  throw Error('API timeout');
}
async function stop(child) {
  if (child.exitCode === null && !child.signalCode) {
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
}
try {
  await ready();
  const products = await rows('items');
  const lots = await rows('Batch');
  expect(products).toHaveLength(9);
  for (const product of products) {
    const units = lots.filter(b => b.itemId === product.id).reduce((n,b) => n + b.quantity, 0);
    expect(product.quantity).toBe(units);
  }
  const itemId = products.find(i => i.name === 'Kosiarka').id;
  const post = (path, body) => fetch(url + '/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const issue = quantity => post('Batch/wydanie', { itemId, quantity });
  for (const quantity of [-1, 0, 8]) expect((await issue(quantity)).status).toBe(400);
  expect((await post('Batch', { ...lots[0], itemId: 99999 })).status).toBe(400);
  expect((await post('items', {name:'Invalid', price:-1, quantity:5})).status).toBe(400);
  expect((await fetch(url + '/api/items/' + itemId, {method:'DELETE'})).status).toBe(409);
  expect(await rows('Batch')).toEqual(lots);
  const responses = await Promise.all([issue(5), issue(5)]);
  expect(responses.map(r => r.status).sort()).toEqual([200, 400]);
  expect((await rows('items')).find(i => i.id === itemId).quantity).toBe(2);
  console.log('PASS consistent stock, invalid requests, delete protection, concurrent dispatch');
  browser = await chromium.launch();
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  p.on('pageerror', console.error);
  const find = (s) => p.locator(s),
    click = (name) => p.getByRole('button', { name, exact: true }).click(),
    field = (n) => find('[formcontrolname="' + n + '"]'),
    fill = (n, v) => field(n).fill(String(v));
  const save = async (name = 'Zapisz') => {
    await find('dialog').getByRole('button', { name, exact: true }).click();
    await expect(find('dialog')).toBeHidden();
    await expect(find('main>div')).toBeVisible();
  };
  await p.goto(url);
  await expect(find('.stats strong').first()).toHaveText(String((await rows('items')).length));
  if (process.argv.includes('--layout')) await checkLayout(p, url);
  for (const width of [1440, 1024, 768, 375]) {
    await p.setViewportSize({ width, height: 820 });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await click('EN');
  await find('[title="Toggle theme"]').click();
  await p.reload();
  await expect(find('body')).toHaveClass('dark');
  await p.getByText('Products', { exact: true }).first().click();
  await click('PL');
  await click('Dodaj produkt');
  await expect(p.getByText('Zapisz', { exact: true })).toBeDisabled();
  const name = 'TEST-' + randomUUID();
  await fill('name', name);
  await fill('quantity', 7);
  await fill('price', 12.15);
  await save();
  const search = () => find('[type=search]').fill(name);
  await search();
  await expect(find('tbody tr')).toHaveCount(1);
  const item = async () => (await rows('items')).find((i) => i.name === name);
  expect((await item()).price).toBe(12.15);
  await click('Dodaj produkt');
  await fill('name', name);
  await fill('quantity', 2);
  await save();
  expect((await item()).quantity).toBe(9);
  await find('[title="Edytuj"]').click();
  await expect(field('quantity')).toBeDisabled();
  await fill('price', 14);
  await save();
  const id = (await item()).id;
  expect((await item()).quantity).toBe(9);
  expect((await item()).price).toBe(14);
  await find('nav a').last().click();
  await expect(find('table')).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await search();
  const select = () => field('itemId').selectOption({ label: name + ' (#' + id + ')' });
  for (const n of [1, 2]) {
    await click('Dodaj partię');
    await select();
    await fill('batchNumber', 'T' + n);
    await fill('date', '2026-01-0' + (3 - n));
    await fill('status', 'OK');
    await fill('quantity', 4);
    await fill('price', 10);
    await save();
  }
  const batches = async () =>
    (await rows('Batch')).filter((b) => b.itemId === id).sort((a, b) => a.id - b.id);
  await find('[title="Edytuj"]').first().click();
  await fill('price', 13);
  await save();
  expect((await batches())[0].price).toBe(13);
  await click('Wydaj towar');
  await select();
  await fill('quantity', 18);
  await expect(find('dialog .primary')).toBeDisabled();
  await fill('quantity', 5);
  await save('Wydaj towar');
  expect((await batches()).map((b) => b.quantity)).toEqual([7, 2, 3, 0]);
  expect((await item()).quantity).toBe(12);
  async function remove() {
    await find('[title="Usuń"]').first().click();
    await save('Usuń');
  }
  for (let i = 0; i < 4; i++) await remove();
  expect(await batches()).toHaveLength(0);
  await find('nav a').nth(1).click();
  await search();
  await remove();
  expect(await item()).toBeUndefined();
  await expect(find('tbody')).toContainText('Brak wyników');
  // Additional rows exercise pagination only in the isolated demo database.
  for (let n = 0; n < 11; n++) {
    const response = await fetch(url + '/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name + n, quantity: n, price: 1 }),
    });
    expect(response.ok).toBe(true);
  }
  await p.reload();
  await search();
  await expect(find('tbody tr')).toHaveCount(10);
  await find('[aria-label="Sortuj"]').selectOption('quantity');
  await find('.list footer button').last().click();
  await expect(find('tbody tr')).toHaveCount(1);
  await expect(find('tbody .badge')).toHaveText('10');
  await find('[aria-label="Stan"]').selectOption('no');
  await expect(find('tbody .badge')).toHaveText('0');
  await stop(api);
  await find('[title="Odśwież"]').click();
  await expect(find('[role=alert]')).toBeVisible();
  api = start();
  await ready();
  await click('Ponów');
  await expect(find('table')).toBeVisible();
  console.log(
    'PASS dashboard, languages, theme, widths, CRUD, search, validation, FIFO, offline, retry',
  );
} finally {
  await Promise.all([stop(api), stop(server), browser?.close()]);
}
