import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('shows the headline and primary links', async ({ page }) => {
  await expect(page).toHaveTitle('Peter Wang');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'I build tools that make engineering teams faster.',
  );
  await expect(page.getByRole('link', { name: 'Résumé (PDF)' })).toHaveAttribute(
    'href',
    'resume/Peter-Wang-Resume.pdf',
  );
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/peterwwang/',
  );
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/pwang19',
  );
});

test('career pipeline opens on the latest role and switches stages on click', async ({ page }) => {
  const observe = page.getByRole('radio', { name: /Observe/ });
  const automate = page.getByRole('radio', { name: /Automate/ });
  const latest = page.getByText('Co-built a weekly quarantine-tracking job');
  const older = page.getByText('Wrote the migration guide 2 peer engineers used');

  await expect(observe).toBeChecked();
  await expect(latest).toBeVisible();
  await expect(older).toBeHidden();

  await page.locator('label[for="stage-automate"]').click();
  await expect(automate).toBeChecked();
  await expect(older).toBeVisible();
  await expect(latest).toBeHidden();
});

test('career pipeline stages switch from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no hardware keyboard on mobile');
  await page.getByRole('radio', { name: /Observe/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /Deploy/ })).toBeChecked();
  await expect(page.getByRole('link', { name: 'saucedemo-playwright' })).toBeVisible();
});

test('page never scrolls horizontally', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('résumé PDF is published', async ({ request }) => {
  const res = await request.get('/resume/Peter-Wang-Resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('application/pdf');
});

test('side projects show LittleGoggles then ListApp', async ({ page }) => {
  const cards = page.locator('#page-home .grid .card h3');
  await expect(cards).toHaveText(['LittleGoggles', 'ListApp']);
});
