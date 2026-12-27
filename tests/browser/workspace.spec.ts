import { test, expect } from '@playwright/test';

test('the handoff timeline preserves the checkpoint and blocks the previous lease', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Handoff control.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Handoff timeline' })).toBeVisible();
  const timeline = page.getByRole('list', { name: 'Handoff events' });
  const authority = page.getByRole('region', { name: 'Execution authority' });
  const continuity = page.getByRole('region', { name: 'Checkpoint continuity' });
  await expect(timeline.getByRole('button', { name: 'Handoff accepted' })).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Restart replay' }).click();
  await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await timeline.getByRole('button', { name: 'Checkpoint 01 accepted' }).click();
  await continuity.locator('summary').filter({ hasText: 'Inspect checkpoint' }).click();
  await continuity.locator('summary').filter({ hasText: 'Discover a remote agent' }).click();
  await expect(continuity.getByRole('link', { name: 'Official source' })).toHaveAttribute('href', /a2a-protocol\.org/);
  const digest = await continuity.locator('.checkpoint-digest code').getAttribute('title');

  await timeline.getByRole('button', { name: 'Handoff rejected' }).click();
  await expect(authority.getByText('Atlas', { exact: true })).toBeVisible();
  await expect(authority.locator('.epoch-block strong')).toHaveText('01');
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(timeline.getByRole('button', { name: 'Sable accepted the offer' })).toHaveAttribute('aria-current', 'step');
  await expect(authority.getByText('Atlas', { exact: true })).toBeVisible();
  await timeline.getByRole('button', { name: 'Handoff accepted' }).click();
  await expect(authority.getByText('Sable', { exact: true })).toBeVisible();
  await expect(authority.locator('.epoch-block strong')).toHaveText('02');
  await expect(continuity.locator('.checkpoint-digest code')).toHaveAttribute('title', digest!);
  await expect(continuity.getByText('Preserved across the handoff')).toBeVisible();
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByText('STALE_EPOCH', { exact: true })).toBeVisible();
  await timeline.getByRole('button', { name: 'Brief completed' }).click();
  await expect(authority.getByText('Closed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
});

test('navigation, verification disclosures and narrow layouts', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Requirements', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agreed requirements' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const isMobile = testInfo.project.name === 'mobile';
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  await navigation.getByRole('link', { name: 'Agents', exact: true }).click();
  await page.getByRole('button', { name: 'Relay relay' }).click();
  await expect(page.getByText('Omits warnings and uncertainty to produce short promotional notes.')).toBeVisible();

  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  await navigation.getByRole('link', { name: 'Verification', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'GenLayer Studio preflight' })).toBeVisible();
  await expect(page.getByText(/single unsigned leader execution/)).toBeVisible();
  await expect(page.getByText(/All 16 transactions on the patched deployment finalized/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download finalized Clarke evidence' })).toHaveAttribute('href', '/clarke-finalized-evidence.json');
  await expect(page.getByRole('heading', { name: 'Original deployment history' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download Studio receipt evidence' })).toHaveAttribute('download', 'epochlatch-studio-model-preflight.json');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.goto('/#reviewer');
  await expect(page.getByRole('heading', { name: 'Run log' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();

  await page.getByRole('link', { name: 'Live network' }).click();
  await expect(page.getByText('Live state unavailable. No approved deployment address is configured.')).toBeVisible();
  await expect(page.getByText('Transactions on hold', { exact: true })).toBeVisible();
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

test('capture control-room preview', async ({ page }, testInfo) => {
  test.skip(process.env.EPOCHLATCH_CAPTURE !== '1', 'Optional screenshot capture');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Handoff timeline' })).toBeVisible();
  await expect(await page.evaluate(async () => {
    await document.fonts.ready;
    const art = new Image();
    art.src = '/brand/control-room.jpg';
    await art.decode();
    return art.naturalWidth;
  })).toBeGreaterThan(0);
  await page.screenshot({ path: `artifacts/control-room-${testInfo.project.name}.png`, animations: 'disabled', fullPage: true, scale: 'css' });
});
