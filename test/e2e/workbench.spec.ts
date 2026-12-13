import { expect, test } from './fixtures/example-page.ts';

// The examples page itself (the rail, the Config tab and the theme), not a player feature. The other specs cover the
// players and run axe on the default (dark) theme.

test('workbench: the filter narrows the rail, and Enter opens the first match', async ({ examplePage, page }) => {
  await examplePage.open('minimal-v4');
  await page.keyboard.press('/');
  const filter = page.getByRole('searchbox', { name: 'Filter examples' });
  await expect(filter).toBeFocused();

  await filter.fill('zzz');
  await expect(page.getByText('No example matches the filter.')).toBeVisible();

  await filter.fill('chapters');
  await expect(page.locator('.preset')).toHaveText(['Chapters']);
  await filter.press('Enter');
  await expect(page).toHaveURL(/[?&]preset=chapters(&|$)/);
  await page.evaluate(() => window.examples.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chapters');
});

test('workbench: a Config edit runs the player again and goes in the link; Reset removes it', async ({ examplePage, page }) => {
  await examplePage.open('colors');
  await page.getByRole('tab', { name: 'Config' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Config' });
  const text = panel.getByRole('textbox', { name: 'Player options, JSON' });
  const run = panel.getByRole('button', { name: /^Run/ });

  await text.fill('{ "cloudName": ');
  await run.click();
  await expect(text).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#config-errors')).toContainText('Not valid JSON');

  await text.fill(JSON.stringify({ cloudName: 'demo', publicId: 'dog', loop: true }));
  await run.click();
  await expect(page).toHaveURL(/[?&]config=/);
  await expect(page.getByText('Edited', { exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => (window.examples.players[0] as { currentPublicId?: () => string } | undefined)?.currentPublicId?.()))
    .toBe('dog');

  // The link alone gives the same edited example
  await page.reload();
  await page.evaluate(() => window.examples.ready);
  await expect(page.getByText('Edited', { exact: true })).toBeVisible();
  await expect(page.locator('#code')).toContainText("publicId: 'dog'");

  await page.getByRole('tab', { name: 'Config' }).click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page).not.toHaveURL(/[?&]config=/);
  await expect(page.getByText('Edited', { exact: true })).toBeHidden();
});

test('workbench: the theme switch gives the light theme, which is kept and has no axe violations', async ({ examplePage, page }) => {
  await examplePage.open('minimal-v4');
  const theme = page.getByRole('button', { name: 'Light theme' });
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  await theme.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(theme).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await page.evaluate(() => window.examples.ready);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  // Each tab panel in turn: their colors differ
  for (const name of ['Code', 'Events', 'Config', 'Console']) {
    await page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
    expect(await examplePage.axe(), name).toEqual([]);
  }
});
