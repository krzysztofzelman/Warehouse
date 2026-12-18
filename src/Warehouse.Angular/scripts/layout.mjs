import { expect } from '@playwright/test';
export async function checkLayout(p, url) {
  const sizes = [
    [1920, 1080],
    [1536, 864],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [375, 812],
  ];
  const dialog = p.locator('dialog');
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  for (const theme of ['light', 'dark']) {
    for (const lang of ['pl', 'en']) {
      for (const view of ['dashboard', 'products', 'batches']) {
        await p.goto(url + '/' + view);
        await expect(p.locator('table')).toBeVisible();
        await expect(p.locator('html')).toHaveAttribute('lang', lang);
        expect(await p.locator('body').evaluate((b) => b.classList.contains('dark'))).toBe(
          theme === 'dark',
        );
        for (const [width, height] of sizes) {
          await p.setViewportSize({ width, height });
          const check = async () => {
            expect(
              await p.evaluate(() => document.documentElement.scrollWidth),
            ).toBeLessThanOrEqual(width);
            expect(
              await p
                .locator('header button,nav a,.toolbar button,.tools button,dialog[open] button')
                .evaluateAll((nodes) =>
                  nodes
                    .filter(
                      (n) =>
                        n.getBoundingClientRect().right > innerWidth + 1 ||
                        n.scrollWidth > n.clientWidth + 1,
                    )
                    .map((n) => n.outerHTML),
                ),
            ).toEqual([]);
          };
          const shot = async (name) => {
            await check();
            if (lang === 'pl' && [1536, 375, 768, 1024].includes(width))
              await p.screenshot({
                path: 'test-results/ui/' + theme + '-' + width + '-' + name + '.png',
                fullPage: !(await dialog.isVisible()),
              });
          };
          await p.mouse.move(0, 0);
          await p.evaluate(() => document.activeElement?.blur());
          await shot(view);
          if (width <= 390)
            expect(await p.locator('.scroll').evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(
              true,
            );
          const trigger = p.locator(view === 'dashboard' ? 'nav button' : '.toolbar .primary');
          await trigger.click();
          await expect(dialog).toBeVisible();
          await expect(dialog.locator('input,select').first()).toBeFocused();
          if (view === 'dashboard') {
            const select = dialog.locator('select');
            for (let i = 1; i < (await select.locator('option').count()); i++) {
              await select.selectOption({ index: i });
              if (await dialog.locator('.primary').isEnabled()) break;
            }
          }
          expect(
            await dialog.evaluate(
              (d) =>
                d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().bottom <= innerHeight,
            ),
          ).toBe(true);
          await shot(view === 'dashboard' ? 'dispatch' : view + '-add');
          await p.keyboard.press('Escape');
          await expect(dialog).toBeHidden();
          await expect(trigger).toBeFocused();
        }
        if (view === 'products') {
          await p.setViewportSize({ width: 1280, height: 720 });
          await p.locator('th').nth(2).getByRole('button').click();
          await expect(p.locator('th').nth(2)).toHaveAttribute('aria-sort', 'ascending');
          await expect(p.locator('.tools select').last()).toHaveValue('quantity');
          const stock = await p
            .locator('tbody .badge')
            .evaluateAll((ns) => ns.map((n) => Number(n.textContent)));
          expect(stock).toEqual([...stock].sort((a, b) => a - b));
        }
      }
      await p.getByRole('button', { name: lang === 'pl' ? 'EN' : 'PL', exact: true }).click();
    }
    await p.locator('header button:has(w-icon)').last().click();
  }
  await p.goto(url);
  await expect(p.locator('.stats')).toBeVisible();
  expect(errors).toEqual([]);
  console.log('PASS 8 sizes × 2 languages × 2 themes × 3 views and dialogs, focus, Escape, sort');
}
