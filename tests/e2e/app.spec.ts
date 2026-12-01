import { expect, test, type Page } from '@playwright/test';

import { useWorkspaceFixture } from './workspaceFixture';

async function expectNoPageOverflow(page: Page) {
  const scroll = page.locator('ion-page:visible ion-content, .ion-page:visible ion-content').last();
  await expect(scroll).toBeVisible();
  const overflow = await scroll.evaluate(async (content) => {
    const ionic = content as HTMLElement & { getScrollElement(): Promise<HTMLElement> };
    const area = await ionic.getScrollElement();
    return area.scrollWidth - area.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

test('landing links to sign in and registration at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(page).toHaveTitle('MatchPath AI');
  await expect(page.getByRole('heading', { name: 'Find the right technology for your business.' })).toBeVisible();
  await expectNoPageOverflow(page);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expectNoPageOverflow(page);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expectNoPageOverflow(page);
});

test('protected pages redirect to login when signed out', async ({ page }) => {
  await page.goto('/msme/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

for (const width of [390, 1440]) {
  test.describe('workspaces at ' + width + ' px', () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width, height: 900 }); });

    test('MSME can navigate profile, assessment, matches, and shared screens', async ({ page }) => {
      await useWorkspaceFixture(page, 'msme');
      for (const [path, heading] of [
        ['/msme/dashboard', 'Welcome, Test'], ['/msme/business-profile', 'Business profile'],
        ['/msme/assessment', 'Business technology assessment'], ['/msme/technology-matching', 'Cabinet dryer'],
        ['/assistant', 'Ask about technologies and programs'], ['/directory', 'Processing Lab'],
        ['/reports', 'Assessment summary']
      ]) {
        await page.goto(path);
        await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
        await expectNoPageOverflow(page);
      }
      const aiAvailable = width === 1440;
      await page.route('**/api/assessment-follow-ups', async (route) => {
        const input = route.request().postDataJSON();
        expect(input.product).toBe('Dried mango packs');
        expect(input.challenge).toContain('High humidity');
        expect(input).not.toHaveProperty('budgetPhp');
        if (!aiAvailable) {
          await route.fulfill({ status: 503, json: { error: 'Provider unavailable' } });
          return;
        }
        await route.fulfill({ json: { questions: [{ id: 'ai-test-01', question: 'What drying time do you need between batches?', reason: 'Helps evaluate throughput.' }] } });
      });
      await page.goto('/msme/assessment');
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('alert')).toContainText('Enter your product');
      await page.getByLabel('What is your main product or service?').fill('Dried mango packs');
      await page.getByLabel('How do you make or deliver it today?').fill('Slice, dry and pack the mangoes in batches.');
      await page.getByLabel('What is the biggest problem you want to solve?').fill('The drying results vary between batches.');
      await page.getByRole('checkbox', { name: 'Quality or consistency' }).check();
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('heading', { name: 'Operations and resources' })).toBeVisible();
      await page.getByLabel('Amount', { exact: true }).fill('12');
      await page.getByLabel('Unit', { exact: true }).fill('kg');
      await page.getByLabel('Time period').selectOption({ label: 'Batch' });
      await page.getByLabel('Estimated budget in pesos').fill('42000');
      await page.getByRole('checkbox', { name: 'High humidity' }).check();
      await page.getByLabel('Digital readiness').selectOption({ label: 'Basic' });
      await page.getByRole('combobox', { name: 'Inventory tracking', exact: true }).selectOption('manual');
      await page.getByLabel('Financial records').selectOption('manual');
      await page.getByLabel('Online presence').selectOption('social');
      await page.getByLabel('Internet connectivity').selectOption('limited');
      await expectNoPageOverflow(page);
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('heading', { name: 'Food Processing questions' })).toBeVisible();
      if (aiAvailable) {
        await page.getByRole('textbox', { name: /What drying time/ }).fill('Six hours');
      } else {
        await expect(page.getByRole('status')).toContainText('You can continue');
      }
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByText('12 kg per batch', { exact: true })).toBeVisible();
      await expect(page.getByText('High humidity', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Submit assessment' }).click();
      await expect(page).toHaveURL(/technology-matching/);
      await expect(page.getByText('Why it fits', { exact: true })).toBeVisible();
      const saved = await page.evaluate(() => Reflect.get(window, 'fixtureSubmittedAssessment'));
      expect(saved).toMatchObject({ budgetRange: 'medium', guided: { product: 'Dried mango packs', budgetPhp: 42000, environmentalConditions: ['High humidity'] } });
      if (aiAvailable) expect(saved.guided.followUps[0]).toMatchObject({ origin: 'deepseek', answer: 'Six hours' });
      await page.getByText('View assessment answers', { exact: true }).click();
      await expect(page.locator('details[open]').getByText('Dried mango packs', { exact: true })).toBeVisible();
    });

    test('DOST reviewer can act on a recommendation', async ({ page }) => {
      await useWorkspaceFixture(page, 'dost');
      await page.goto('/dost/dashboard');
      await page.getByRole('button', { name: /recommendations awaiting review/i }).click();
      await expect(page.getByRole('heading', { name: 'Cabinet dryer' })).toBeVisible();
      await expectNoPageOverflow(page);
      await page.getByRole('button', { name: 'Approve', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'marked approved' })).toBeVisible();
    });

    test('admin can view all staff modules and mobile record cards', async ({ page }) => {
      await useWorkspaceFixture(page, 'admin');
      await page.goto('/admin/dashboard');
      await expect(page.getByRole('heading', { name: 'Good day, Test!' })).toBeVisible();
      for (const [label, content] of [
        ['User Management', 'Demo Organization'], ['MSME Management', 'Morning Harvest'],
        ['Assessments', 'Morning Harvest'], ['Assigned Cases', 'Drying process consultation'],
        ['My Profile', 'member@example.test']
      ]) {
        if (width < 850) await page.getByRole('button', { name: 'Toggle workspace navigation' }).click();
        await page.locator('#staff-navigation').getByRole('button', { name: label, exact: true }).click();
        await expect(page.getByText(content, { exact: true }).first()).toBeVisible();
        await expectNoPageOverflow(page);
        if (label === 'Assessments') {
          await page.getByRole('button', { name: 'View', exact: true }).click();
          await expect(page.getByRole('heading', { name: 'Morning Harvest assessment details' })).toBeVisible();
          await expect(page.getByText('Dried mango', { exact: true })).toBeVisible();
        }
        if (label === 'MSME Management') {
          const table = page.getByRole('table', { name: 'Businesses' });
          await expect(table.getByRole('columnheader', { name: 'Updated' })).toHaveAttribute('aria-sort', 'descending');
          const employees = table.getByRole('columnheader', { name: 'Employees' });
          await employees.getByRole('button').click();
          await expect(employees).toHaveAttribute('aria-sort', 'descending');
          await expect(table.getByRole('row').nth(1)).toContainText('Workshop Two');
          await employees.getByRole('button').click();
          await expect(employees).toHaveAttribute('aria-sort', 'ascending');
          await expect(table.getByRole('row').nth(1)).toContainText('Morning Harvest');
        }
      }
    });

    test('expert case shows a status, last update, and save action together', async ({ page }) => {
      await useWorkspaceFixture(page, 'expert');
      await page.goto('/expert/dashboard');
      await expect(page.getByRole('heading', { name: 'Drying process consultation' })).toBeVisible();
      await expect(page.getByText(/last updated/i)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save update' })).toBeEnabled();
      await expectNoPageOverflow(page);
    });
  });
}

test('first-use workspace announces loading before showing a profile action', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme', 'empty', true);
  await page.goto('/msme/dashboard');
  await expect(page.getByRole('status', { name: 'Loading your workspace' })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('matchpath-fixture-ready')));
  await expect(page.getByRole('link', { name: 'Set up business profile' })).toBeVisible();
});

test('a failed workspace request announces its error', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme', 'error');
  await page.goto('/msme/dashboard');
  await expect(page.getByRole('alert')).toHaveText('The fixture workspace is unavailable.');
});

test('technical assistant displays the submitted question, reference excerpt, and directory link', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/assistant');
  await page.getByRole('textbox', { name: 'Your question' }).fill('How should I compare dryer capacity?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Question asked' })).toContainText('How should I compare dryer capacity?');
  const references = page.getByRole('region', { name: 'Available references' });
  await references.getByText('Food processing guide', { exact: false }).click();
  await expect(references.getByText('Measure the batch volume before selecting equipment.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Browse experts and programs' })).toBeVisible();
});
