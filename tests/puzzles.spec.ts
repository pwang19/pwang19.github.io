import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#puzzles');
});

const maze = (page: Page) => page.locator('#maze');
const stats = (page: Page) => page.locator('#maze-stats');
const solutionButton = (page: Page) => page.getByRole('button', { name: 'Show solution' });

// Re-check the drawn maze independently of the page's own code: it must be a
// perfect maze (a tree over every cell), so it has exactly one solution.
async function checkPerfect(page: Page, n: number) {
  const encoded = await maze(page).getAttribute('data-maze');
  const open = encoded!.split(',');
  expect(open).toHaveLength(n * n);
  const step: Record<string, number> = { N: -n, S: n, E: 1, W: -1 };
  const passages = open.reduce((sum, dirs) => sum + dirs.length, 0) / 2;
  expect(passages).toBe(n * n - 1);
  const seen = new Set([0]);
  for (const c of seen) for (const d of open[c]) seen.add(c + step[d]);
  expect(seen.size).toBe(n * n);
}

test('introduces the books without prices', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LittleGoggles puzzles');
  await expect(page.locator('#page-puzzles')).toContainText('4 travel-themed books');
  await expect(page.locator('#page-puzzles')).not.toContainText('$');
});

test('draws a solvable 8×8 maze by default', async ({ page }) => {
  await expect(page.getByRole('radio', { name: '8×8' })).toBeChecked();
  await expect(stats(page)).toContainText(/^8×8 · every cell reachable · one path to the finish · \d+ steps · \d+ wrong turns$/);
  await checkPerfect(page, 8);
});

test('each size draws a perfect maze', async ({ page }) => {
  for (const n of [6, 10]) {
    await page.getByText(`${n}×${n}`, { exact: true }).click();
    await expect(stats(page)).toContainText(`${n}×${n} · every cell reachable`);
    await expect(maze(page)).toHaveAttribute('aria-label', `${n} by ${n} maze from the top-left corner to the bottom-right corner`);
    await checkPerfect(page, n);
  }
});

test('the solution can be shown, and a new maze hides it', async ({ page }) => {
  const path = page.locator('#maze .solution');
  await expect(path).toBeHidden();
  await solutionButton(page).click();
  await expect(solutionButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(path).toBeVisible();

  const before = await maze(page).getAttribute('data-maze');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(maze(page)).not.toHaveAttribute('data-maze', before!);
  await expect(solutionButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(path).toBeHidden();
  await checkPerfect(page, 8);
});

test('the solution path runs from start to finish through open passages', async ({ page }) => {
  const steps = Number((await stats(page).textContent())!.match(/(\d+) steps/)![1]);
  const points = (await page.locator('#maze .solution').getAttribute('points'))!.trim().split(' ');
  expect(points).toHaveLength(steps + 1);
  expect(points[0]).toBe('24,24');
  expect(points.at(-1)).toBe('304,304');
});

test('lists the six workflow stages in order', async ({ page }) => {
  await expect(page.locator('.flow strong')).toHaveText([
    'Research', 'Theme and page plan', 'Art', 'Puzzles', 'Layout and QA', 'Release',
  ]);
});

test('projects and lab link to the demo', async ({ page }) => {
  await page.goto('/#projects');
  await page.getByRole('article').filter({ hasText: 'LittleGoggles puzzles (demo)' }).getByRole('link', { name: 'Try it' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LittleGoggles puzzles');
  await page.goto('/#lab');
  await page.getByRole('link', { name: 'Try the maze generator →' }).click();
  await expect(page).toHaveURL(/#puzzles$/);
});

test('page never scrolls horizontally', async ({ page }) => {
  await page.getByText('10×10', { exact: true }).click();
  await solutionButton(page).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
