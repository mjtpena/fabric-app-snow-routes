import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const SUPERINTENDENT = 'Claire Halvorsen';

test('smoke: loads contour map, switches lens, logs driver road report without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await openApp(page, '/', SUPERINTENDENT);
  await expect(page.getByTestId('contour-map')).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Riders/ }).click();

  await page.goto('/#/notes');
  await page.getByLabel('Driver note').fill('Fresh slush on lower valley bridge.');
  await page.getByRole('button', { name: 'Log report' }).click();
  await expect(page.getByText('Fresh slush on lower valley bridge.')).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC4: normal decision when model says snow-route is refused without 40-char reason', async ({ page }) => {
  await openApp(page, '/board', SUPERINTENDENT);

  // R-01 is first in select and its model mode is snow-route; default decision mode is normal
  await page.getByLabel(/Reason/).fill('Too short');
  await page.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByText(/at least 40 characters/i)).toBeVisible();

  await page
    .getByLabel(/Reason/)
    .fill('County salt truck sanded Cedar Ridge Hill at 04:50; supervisor test drive confirmed full traction.');
  await page.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByText(/County salt truck sanded Cedar Ridge Hill/)).toBeVisible();
});

test('AC5: changing surface dial changes thread skipped counts and list view together', async ({ page }) => {
  await openApp(page, '/', SUPERINTENDENT);

  const threadR01 = page.getByTestId('route-thread-R-01');
  await expect(threadR01).toHaveAttribute('data-skipped', '1');

  // Switch surface dial to Ice -> all stops skipped (>1)
  await page.getByTestId('surface-dial').getByRole('radio', { name: 'Ice' }).click();
  const iceSkipped = await threadR01.getAttribute('data-skipped');
  expect(Number(iceSkipped)).toBeGreaterThan(10);

  // Switch to List view and verify R-01 shows the same skipped count
  await page.getByRole('radio', { name: 'List' }).click();
  const rowR01 = page.getByTestId('list-row-R-01');
  await expect(rowR01).toContainText(String(iceSkipped));
});
