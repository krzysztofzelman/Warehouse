import { mkdirSync } from 'node:fs';
import { checkLayout } from './layout.mjs';
import { chromium, expect } from '@playwright/test';
import { DatabaseSync, backup } from 'node:sqlite';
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
const file = resolve('test-results/test-' + randomUUID() + '.db');
const db = new DatabaseSync('../../data/warehouse.db', { readOnly: true });
await backup(db, file);
db.close();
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
  await fill('quantity', 8);
  await save();
  const id = (await item()).id;
  expect((await item()).quantity).toBe(8);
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
  await fill('quantity', 9);
  await expect(find('dialog .primary')).toBeDisabled();
  await fill('quantity', 5);
  await save('Wydaj towar');
  expect((await batches()).map((b) => b.quantity)).toEqual([0, 3]);
  expect((await item()).quantity).toBe(3);
  async function remove() {
    await find('[title="Usuń"]').first().click();
    await save('Usuń');
  }
  await remove();
  await remove();
  expect(await batches()).toHaveLength(0);
  await find('nav a').nth(1).click();
  await search();
  await remove();
  expect(await item()).toBeUndefined();
  await expect(find('tbody')).toContainText('Brak wyników');
  // Additional rows exercise pagination only on the disposable SQLite copy.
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
