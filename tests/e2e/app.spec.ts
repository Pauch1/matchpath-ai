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
        ['Assessments', 'Morning Harvest'], ['Technology Recommendations', 'Cabinet dryer'], ['Assigned Cases', 'Drying process consultation'],
        ['My Profile', 'member@example.test']
      ]) {
        if (width < 850) await page.getByRole('button', { name: 'Toggle workspace navigation' }).click();
        await page.locator('#staff-navigation').getByRole('button', { name: label, exact: true }).click();
        await expect(page.getByText(content, { exact: true }).first()).toBeVisible();
        await expectNoPageOverflow(page);
        if (label === 'Technology Recommendations') {
          await page.getByText('View assessment evidence and fit', { exact: true }).first().click();
          for (const detail of ['Drying consistency', 'Consistent drying', 'Less product waste', 'Verify the electrical supply']) {
            await expect(page.getByText(detail, { exact: true })).toBeVisible();
          }
          await expectNoPageOverflow(page);
        }
        if (label === 'Assigned Cases') {
          await expect(page.getByRole('button', { name: 'Create referral', exact: true })).toHaveCount(0);
          await page.getByLabel('Referral status').selectOption('resolved');
          await expect(page.getByText('No referrals match this status.')).toBeVisible();
          await page.getByRole('button', { name: 'Check routing in SETUP Approvals' }).click();
          await expect(page.getByRole('table', { name: 'SETUP applications work queue' })).toBeVisible();
        }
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
  const overview = page.getByRole('region', { name: 'Application overview' });
  await expect(overview.getByRole('heading')).toContainText('RTEC');
  await expect(overview).toContainText('Docs submitted');
  await expect(page.getByRole('region', { name: 'Next action' })).toContainText('1 missing document');
  const stages = page.locator('details').filter({ hasText: 'View all SETUP stages' });
  await expect(stages.locator('.pipeline-steps')).toBeHidden();
  await stages.getByText('View all SETUP stages', { exact: true }).click();
  await expect(stages.locator('.pipeline-steps > li')).toHaveCount(7);
  await expect(stages.locator('.pipeline-steps')).toBeVisible();
  await stages.getByText('View all SETUP stages', { exact: true }).click();
  await expect(stages.locator('.pipeline-steps')).toBeHidden();
  await expect(page.getByText('SETUP documentary requirements checklist')).toBeVisible();
  await page.getByRole('button', { name: 'Mark submitted' }).first().click();
  await expectNoPageOverflow(page);

  await useWorkspaceFixture(page, 'dost');
  await page.goto('/dost/dashboard');
  await expect(page.getByRole('region', { name: 'Actionable SETUP queues' })).toHaveCount(0);
  await page.getByRole('button', { name: /SETUP apps in pipeline/i }).click();
  await expect(page.getByRole('table', { name: 'SETUP applications work queue' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ask about this case' })).toHaveCount(0);
  const queue = page.getByRole('table', { name: 'SETUP applications work queue' });
  for (const width of [718, 816, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(queue.getByText('67%', { exact: true })).toBeVisible();
    await expect(queue.getByText('2 of 3', { exact: true })).toBeVisible();
    await expect(queue.getByRole('link', { name: 'Proposal PDF' })).toHaveAttribute('href', /\/api\/applications\/app-1\/proposal\/pdf\?inline=1(?:&token=.+)?$/);
    const queueOverflow = await queue.evaluate((table) => {
      const wrapper = table.parentElement!;
      return wrapper.scrollWidth - wrapper.clientWidth;
    });
    expect(queueOverflow).toBeLessThanOrEqual(1);
    await expectNoPageOverflow(page);
  }
  await queue.getByRole('button', { name: 'Open case', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Ask about this case' })).toBeVisible();
  await expect(queue.getByText('Selected', { exact: true })).toBeVisible();
  await queue.getByRole('button', { name: 'Close case', exact: true }).click();
  await expect(queue.getByText('Selected', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ask about this case' })).toHaveCount(0);
  await queue.getByRole('button', { name: 'Open case', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Run AI Pre-Screening' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Requirements match' })).toContainText(/of.*submitted/);
  await page.getByRole('tab', { name: /RTEC Review/i }).click();
  await expect(page.getByRole('button', { name: 'Prepare referral' })).toHaveCount(0);
  const referral = page.getByRole('region', { name: 'Pathway referrals' });
  await expect(referral).toContainText('Training · DOST PSTO');
  await expect(referral.getByRole('status')).toHaveText('Assigned to Training Coordinator.');
  await expect(referral.getByRole('button', { name: 'Send referral' })).toHaveCount(0);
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
  const trainingQueue = page.getByRole('table', { name: 'SETUP applications work queue' });
  await expect(trainingQueue).toContainText('Training');
  await expect(trainingQueue.getByRole('link', { name: 'Proposal PDF' })).toHaveCount(0);
  await trainingQueue.getByRole('button', { name: 'Open case', exact: true }).first().click();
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
  await expect(page.getByRole('heading', { name: 'Program Calls', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Toggle workspace navigation' }).click();
  await page.locator('#staff-navigation').getByRole('button', { name: 'Program Calls', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Program Calls', exact: true })).toBeVisible();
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

test('patent intake asks only about selected services and saves pathway answers', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/msme/assessment');
  const patent = page.getByRole('checkbox', { name: /Patent, utility model/ });
  const lab = page.getByRole('checkbox', { name: /Laboratory testing & shelf-life/ });
  const equipment = page.getByRole('checkbox', { name: /Machines, equipment/ });
  await patent.check();
  await expect(page.getByLabel('What is your main product or service?')).toHaveCount(0);
  await equipment.check();
  await expect(page.getByLabel('What is your main product or service?')).toBeVisible();
  await equipment.uncheck();
  await lab.check();
  await expect(page.getByRole('textbox', { name: /Which laboratory tests do you need/ })).toBeVisible();
  await lab.uncheck();
  await expect(page.getByRole('textbox', { name: /Which laboratory tests do you need/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('alert')).toContainText('Answer the first question');
  await page.getByRole('textbox', { name: /What are you looking to protect/ }).fill('Patent guidance for a device');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Service details' })).toBeVisible();
  await expect(page.getByText(/What equipment or machinery/)).toHaveCount(0);
  await expect(page.getByLabel('Digital readiness level')).toHaveCount(0);
  await page.getByRole('textbox', { name: /Has this invention, process, or design/ }).fill('No public disclosure');
  await page.getByRole('checkbox', { name: 'Use AI for tailored follow-up questions' }).uncheck();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Patent guidance for a device', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Submit assessment' }).click();
  await expect(page).toHaveURL(/technology-matching/);
  const saved = await page.evaluate(() => Reflect.get(window, 'fixtureSubmittedAssessment'));
  expect(saved).toMatchObject({
    guided: { assistanceTypes: ['patent-ip'], product: '', process: '', equipment: '', followUps: [
      { id: 'assist-ip-kind', answer: 'Patent guidance for a device' },
      { id: 'assist-ip-disclosure', answer: 'No public disclosure' }
    ] }
  });
});
