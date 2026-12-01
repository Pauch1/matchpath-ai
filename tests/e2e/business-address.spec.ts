import { expect, test } from '@playwright/test';

import { useWorkspaceFixture } from './workspaceFixture';

test('selects a Philippine address and prevents saving stale selections', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/msme/business-profile');

  const full = page.getByRole('textbox', { name: 'Full business address' });
  const region = page.getByRole('combobox', { name: 'Region', exact: true });
  const province = page.getByRole('combobox', { name: 'Province or independent city' });
  const city = page.getByRole('combobox', { name: 'City or municipality' });
  const barangay = page.getByRole('combobox', { name: 'Barangay', exact: true });

  await expect(full).toHaveValue('Calapan');
  await expect(page.getByText('Philippine Statistics Authority')).toHaveCount(0);
  await region.selectOption({ label: 'MIMAROPA Region' });
  await province.selectOption({ label: 'Oriental Mindoro' });
  await city.selectOption({ label: 'Victoria' });
  await page.getByRole('searchbox', { name: 'Search barangays' }).fill('gelacio');
  await expect(barangay.getByRole('option')).toHaveCount(2);
  await barangay.selectOption({ label: 'San Gelacio' });
  await page.getByRole('textbox', { name: 'Street, building, or address details' }).fill('12 Rizal Street');
  await expect(full).toHaveValue('12 Rizal Street, San Gelacio, Victoria, Oriental Mindoro');

  await province.selectOption({ label: 'Romblon' });
  await expect(barangay).toBeDisabled();
  await page.getByRole('button', { name: 'Save business profile' }).click();
  await expect(page.getByRole('alert')).toContainText('Select a city or municipality');

  await full.fill('12 Rizal Street, Victoria, Oriental Mindoro');
  await expect(region).toHaveValue('');
  await page.getByRole('button', { name: 'Save business profile' }).click();
  await expect(page.getByText('Business profile saved.')).toBeVisible();
});

test('supports independent cities without a province', async ({ page }) => {
  await useWorkspaceFixture(page, 'msme');
  await page.goto('/msme/business-profile');

  await page.getByRole('combobox', { name: 'Region', exact: true }).selectOption({ label: 'National Capital Region (NCR)' });
  const province = page.getByRole('combobox', { name: 'Province or independent city' });
  const options = await province.getByRole('option').allTextContents();
  const quezonCity = options.find((label) => /Quezon City|City of Quezon/i.test(label));
  expect(quezonCity).toBeTruthy();
  await province.selectOption({ label: quezonCity });
  await page.getByRole('combobox', { name: 'Barangay', exact: true }).selectOption({ label: 'Alicia' });
  await expect(page.getByRole('textbox', { name: 'Full business address' })).toHaveValue(/Alicia, .*Quezon.*National Capital Region/);
});
