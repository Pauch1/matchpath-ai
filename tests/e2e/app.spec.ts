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
      await page.getByRole('button', { name: 'Inspect case dossier & evidence' }).click();
      await expect(page.getByRole('region', { name: 'MSME case dossier' })).toBeVisible();
      await expect(page.getByText('DOST SETUP status & canvassing')).toBeVisible();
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

test('MSME SETUP application checklist and DOST AI pre-screening pipeline work end-to-end', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/msme/setup-application');
  await expect(page.getByRole('heading', { name: 'DOST SETUP application & requirements' })).toBeVisible();
  await expect(page.getByText('SETUP documentary requirements checklist')).toBeVisible();
  await page.getByRole('button', { name: 'Mark submitted' }).first().click();
  await expectNoPageOverflow(page);

  await useWorkspaceFixture(page, 'dost');
  await page.goto('/dost/dashboard');
  await expect(page.getByText('Needs my review')).toBeVisible();
  await expect(page.getByText('Waiting on MSME')).toBeVisible();
  await expect(page.getByText('Ready for endorsement')).toBeVisible();
  await page.getByRole('button', { name: /SETUP apps in pipeline/i }).click();
  await expect(page.getByRole('table', { name: 'SETUP applications work queue' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ask about this case' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run AI Pre-Screening' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Requirements match' })).toContainText('67/100');
  await page.getByRole('button', { name: 'Prepare referral' }).click();
  await page.getByLabel('Referral pathway', { exact: true }).selectOption('Training');
  await page.getByLabel('Receiving account').selectOption('receiver-1');
  await page.getByRole('button', { name: 'Send referral' }).click();
  await expect(page.getByText('Referral sent to the receiving account.')).toBeVisible();
  const note = page.getByPlaceholder('Summary of site validation, RTEC decision, or next required action');
  await note.fill('Check the installation site before forwarding.');
  await expect(page.getByText('Unsaved RTEC draft')).toBeVisible();
  await page.getByRole('tab', { name: /Evidence/i }).click();
  const document = page.locator('.doc-verify-row').filter({ hasText: 'Accomplished DOST TNA Form 01' });
  await document.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(document.getByText('verified', { exact: true })).toBeVisible();
  await expect(document.getByRole('checkbox', { name: 'Hard copy received' })).not.toBeChecked();
  await page.getByRole('tab', { name: /Overview/i }).click();
  await expect(page.getByText('Catalog lead').first()).toBeVisible();
  await expect(page.getByText('Uploaded quotation').first()).toBeVisible();
  await page.getByRole('tab', { name: /RTEC Review/i }).click();
  await expect(note).toHaveValue('Check the installation site before forwarding.');
  await expect(page.getByText('Overall 79/100')).toBeVisible();
  await expect(note).toHaveValue('Check the installation site before forwarding.');
  await page.getByRole('button', { name: 'Copy AI scores to RTEC form' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Copied AI pre-screening draft scores' })).toBeVisible();
  await expectNoPageOverflow(page);
});

test('DOST can filter and review a training-only request without funding fields', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme', 'normal', false, true);
  await page.goto('/msme/dashboard');
  await expect(page.getByText('DOST Training request & checklist')).toBeVisible();
  await expect(page.getByText('Training · Received')).toBeVisible();

  await page.goto('/msme/setup-application');
  await expect(page.getByRole('heading', { name: 'DOST Training request & requirements' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Service fulfillment stages' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Service & referral requirements checklist' })).toBeVisible();
  await expect(page.getByText('Confirm office-specific requirements:')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Advisory readiness check' })).toBeVisible();
  await expect(page.getByText('Requested iFund:')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Form 001/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pinned market-scoping leads for canvassing' })).toHaveCount(0);
  await expectNoPageOverflow(page);

  await useWorkspaceFixture(page, 'dost', 'normal', false, true);
  await page.goto('/dost/dashboard');
  await page.getByRole('button', { name: /SETUP apps in pipeline/i }).click();
  const trackFilter = page.getByRole('combobox', { name: 'Filter by track', exact: true });
  if (await trackFilter.isVisible()) await trackFilter.selectOption('training');
  else {
    await page.locator('summary').filter({ hasText: 'Filters' }).click();
    await page.locator('.mobile-filter-body select').first().selectOption('training');
  }
  await expect(page.getByRole('table', { name: 'SETUP applications work queue' })).toContainText('Training');
  await page.getByRole('tab', { name: /Service Decision/i }).click();
  await expect(page.getByRole('heading', { name: 'Referral / Service Fulfillment' })).toBeVisible();
  await expect(page.getByText('PSTO Training').first()).toBeVisible();
  await expect(page.getByText('Financial score (0–100)', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Overview' }).click();
  await expect(page.getByText('Supplier canvassing & quotation review', { exact: true })).toHaveCount(0);
});

test('MSME market scoping, floating side Chatbot, and DOST Decision Chatbot work end-to-end', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/msme/dashboard');
  await expect(page.getByRole('heading', { name: 'Assistance program matches & alerts' })).toBeVisible();
  await expect(page.getByText('Matched program: DOST-MIMAROPA SETUP 4.0 Q1 Batch Window')).toBeVisible();
  // Floating side chatbot opens right over MSME workspace without leaving the page
  await page.getByRole('button', { name: 'Open MatchPath AI Chatbot' }).click();
  await expect(page.getByRole('dialog', { name: 'MatchPath AI Chatbot' })).toBeVisible();
  await page.getByRole('button', { name: 'Close chatbot', exact: true }).click();
  await expectNoPageOverflow(page);

  await page.goto('/msme/technology-matching');
  await expect(page.getByRole('heading', { name: 'Technical classification & DOST pathway' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Market scoping — Top-5 equipment leads' })).toBeVisible();
  await expect(page.getByText('How this specifically helps your business').first()).toBeVisible();
  await expect(page.getByText('BINZAP / Birman Industrial Equipment')).toBeVisible();
  await expect(page.getByText('DOST-MIMAROPA RSTL / OneLab — Food microbiology and physico-chemical testing')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Estimated business impact & indicative ROI' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Historical DOST beneficiary reference cases' })).toBeVisible();
  await expectNoPageOverflow(page);

  await useWorkspaceFixture(page, 'dost');
  await page.goto('/dost/dashboard');
  await expect(page.getByRole('heading', { name: 'Common Technology Gaps & Potential Beneficiaries' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Event-Driven Assistance Program Calls' })).toBeVisible();
  // Preview program call audience before publishing
  await page.getByText('Publish new assistance call').click();
  await page.getByRole('button', { name: 'Preview matched businesses' }).click();
  await expect(page.getByText(/1 matched business/i)).toBeVisible();
  await expect(page.getByText(/Targeting match only/i)).toBeVisible();
  // Sidebar opens floating side DOST Decision Chatbot without redundant Technical Assistant option
  await page.getByRole('button', { name: 'Toggle workspace navigation' }).click();
  await expect(page.locator('#staff-navigation').getByRole('button', { name: 'Technical Assistant', exact: true })).toHaveCount(0);
  await page.locator('#staff-navigation').getByRole('button', { name: 'Chatbot', exact: true }).click();
  const dostDialog = page.getByRole('dialog', { name: 'DOST Decision Chatbot' });
  await expect(dostDialog).toBeVisible();
  await expect(dostDialog.getByRole('heading', { name: 'DOST Decision Chatbot' })).toBeVisible();
  await expect(dostDialog.getByText('Live readiness breakdown')).toBeVisible();
  await dostDialog.getByRole('button', { name: /dried-mango processor/i }).click();
  await expect(dostDialog.getByRole('log').getByText('Advisory only — DOST officers decide.')).toBeVisible();
  await dostDialog.getByRole('button', { name: 'Close chatbot', exact: true }).click();
  await expectNoPageOverflow(page);
});

test('MSME assessment switches between English and Tagalog while preserving canonical submission values', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  let requestedLanguage = '';
  await page.route('**/api/assessment-follow-ups', async (route) => {
    const input = route.request().postDataJSON();
    requestedLanguage = input.language ?? '';
    await route.fulfill({
      json: {
        questions: [
          {
            id: 'ai-tl-01',
            question: 'Gaano katagal ang kailangang oras ng pagpapatuyo sa bawat batch?',
            reason: 'Makakatulong sa pagpili ng tamang kapasidad ng dryer.'
          }
        ]
      }
    });
  });

  await page.goto('/msme/assessment');
  await expect(page.getByRole('heading', { name: 'Business technology assessment' })).toBeVisible();
  await page.getByRole('button', { name: 'Tagalog', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pagsusuri ng teknolohiya ng negosyo' })).toBeVisible();
  await page.getByLabel('Ano ang inyong pangunahing produkto o serbisyo?').fill('Pinatuyong mangga');
  await page.getByLabel('Paano ninyo ito ginagawa o inihahatid sa ngayon?').fill('Hinihiwa at pinapatuyo nang paisa-isang batch.');
  await page.getByLabel('Ano ang pinakamalaking problemang gusto ninyong masolusyunan?').fill('Hindi pantay ang pagkatuyo tuwing maulan.');
  await page.getByRole('checkbox', { name: 'Kalidad o pagkakapare-pareho' }).check();
  await expectNoPageOverflow(page);
  await page.getByRole('button', { name: 'Magpatuloy' }).click();

  await expect(page.getByRole('heading', { name: 'Operasyon at mga kagamitan' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Mataas ang halumigmig (humidity)' }).check();
  await page.getByLabel('Antas ng kahandaang digital').selectOption({ label: 'Pangunahin (Basic)' });
  await page.getByRole('combobox', { name: 'Pagsubaybay ng imbentaryo', exact: true }).selectOption('manual');
  await page.getByLabel('Mga tala sa pananalapi').selectOption('manual');
  await page.getByLabel('Presensya online').selectOption('social');
  await page.getByLabel('Koneksyon sa internet').selectOption('limited');
  await expectNoPageOverflow(page);
  await page.getByRole('button', { name: 'Magpatuloy' }).click();

  await expect(page.getByRole('heading', { name: 'Mga tanong para sa Food Processing' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Gaano katagal ang kailangang oras/ })).toBeVisible();
  expect(requestedLanguage).toBe('tl');
  await page.getByRole('textbox', { name: /Gaano katagal ang kailangang oras/ }).fill('Anim na oras');
  await expectNoPageOverflow(page);
  await page.getByRole('button', { name: 'Magpatuloy' }).click();

  await expect(page.getByRole('heading', { name: 'Suriin at isumite' })).toBeVisible();
  await expect(page.getByText('Mataas ang halumigmig (humidity)', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Business technology assessment' })).toBeVisible();
  await expect(page.getByText('High humidity', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Submit assessment' }).click();
  await expect(page).toHaveURL(/technology-matching/);
  const saved = await page.evaluate(() => Reflect.get(window, 'fixtureSubmittedAssessment'));
  expect(saved).toMatchObject({
    guided: {
      product: 'Pinatuyong mangga',
      environmentalConditions: ['High humidity']
    }
  });
});
