import { test, expect } from '@playwright/test';

test('wallet-free review preserves the checkpoint and blocks the previous lease', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Agent integration brief' })).toBeVisible();
  await page.getByRole('link', { name: 'Open reviewer mode' }).click();
  await expect(page.getByRole('heading', { name: 'Trace a handoff' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Checkpoint 01 accepted' }).click();
  await expect(page.getByRole('heading', { name: 'Checkpoint 01' })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Discover a remote agent' }).click();
  await expect(page.getByRole('link', { name: 'Official source' })).toHaveAttribute('href', /a2a-protocol\.org/);
  const authority = page.locator('.authority-card');
  const digest = await authority.locator('code').innerText();
  await page.getByRole('button', { name: 'Handoff rejected' }).click();
  await expect(authority.getByText('Atlas', { exact: true })).toBeVisible();
  await expect(authority.locator('.epoch-block strong')).toHaveText('01');
  await page.getByRole('button', { name: 'Handoff accepted' }).click();
  await expect(authority.getByText('Sable', { exact: true })).toBeVisible();
  await expect(authority.locator('.epoch-block strong')).toHaveText('02');
  await expect(authority.locator('code')).toHaveText(digest);
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByText('STALE_EPOCH', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Brief completed' }).click();
  await expect(authority.getByText('Closed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
});

test('navigation, requirements and narrow layouts', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Requirements', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agreed requirements' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Agent directory' }).click();
  await page.getByRole('button', { name: 'Relay relay' }).click();
  await expect(page.getByText('Omits warnings and uncertainty to produce short promotional notes.')).toBeVisible();
  await page.goto('/#live');
  await expect(page.getByText('Live state unavailable. No approved deployment address is configured.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Get live fee quote' })).toHaveCount(0);
});

test('wallet failure and receipt checks fail closed', async ({ page }) => {
  await page.goto('/#live');
  const result = await page.evaluate(async () => {
    const networkModule = '/src/network.ts';
    const { walletError, receiptSucceeded, requireFreshQuote } = await import(networkModule);
    const errors: string[] = [];
    const quote = { verification: { status: 'verified' }, total: 10n };
    for (const [current, now, hash] of [
      [{ ...quote, total: 11n }, 1, 'fixed'],
      [quote, 60000, 'fixed'],
      [quote, 1, 'changed'],
      [{ ...quote, verification: { status: 'unavailable' } }, 1, 'fixed'],
    ] as const) {
      try { requireFreshQuote(quote, current, 0, now, 'fixed', hash); }
      catch (error) { errors.push(String(error)); }
    }
    return { errors, cancelled: walletError({ cause: { code: 4001 } }),
      funds: walletError({ message: 'insufficient funds for gas' }),
      failed: receiptSucceeded({ statusName: 'FINALIZED', executionResultName: 'FINISHED_WITH_ERROR', successful: false }),
      accepted: receiptSucceeded({ statusName: 'ACCEPTED', executionResultName: 'FINISHED_WITH_RETURN', successful: true }),
      completed: receiptSucceeded({ statusName: 'FINALIZED', executionResultName: 'FINISHED_WITH_RETURN', successful: true }) };
  });
  expect(result.errors).toHaveLength(4);
  expect(result.cancelled).toContain('cancelled');
  expect(result.funds).toContain('Insufficient test GEN');
  expect(result.failed).toBe(false);
  expect(result.accepted).toBe(false);
  expect(result.completed).toBe(true);
});

test('capture reviewer QA', async ({ page }, testInfo) => {
  test.skip(process.env.EPOCHLATCH_CAPTURE !== '1', 'Optional screenshot capture');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Agent integration brief' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `artifacts/workspace-${testInfo.project.name}.png`, animations: 'disabled', fullPage: true });
  await page.goto('/#reviewer');
  await page.getByRole('button', { name: 'Handoff accepted' }).click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({ path: `artifacts/reviewer-${testInfo.project.name}.png`, animations: 'disabled', fullPage: true });
});
