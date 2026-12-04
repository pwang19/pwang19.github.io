import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

    for (const path of ['/', '/#projects', '/#lab', '/#analyzer', '/#puzzles']) {
      test(`no WCAG A/AA violations on ${path}`, async ({ page }) => {
        await page.goto(path);
        // Unhide every career stage panel so all of them get scanned too.
        await page.locator('.stage-panel').evaluateAll((panels: HTMLElement[]) => panels.forEach(p => { p.hidden = false; }));
        // Solve the analyzer demo so its revealed results get scanned too.
        if (path === '/#analyzer') {
          await page.getByText('payments', { exact: true }).click();
          await page.getByRole('button', { name: /^Day 18:/ }).click();
        }

        // Show the maze solution so it gets scanned too.
        if (path === '/#puzzles') await page.getByRole('button', { name: 'Show solution' }).click();

        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        expect(results.violations.map(v => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
      });
    }
  });
}
