import { describe, expect, test } from 'vitest';

import { chunk, rank } from '@/services/knowledgeService';
import { buildPathway, budgetFit, matchTechnologies, overallReadiness } from '@/services/matchingEngine';
import type { AssessmentAnswers } from '@/types/workspace';

const base: AssessmentAnswers = {
  digitalMaturity: 2, inventoryManagement: 'manual', accountingMethod: 'manual',
  onlinePresence: 'none', productionChallenges: [], connectivity: 'reliable',
  budgetRange: 'medium', goals: []
};

describe('matching engine', () => {
  test('ranks results by fit score, highest first', () => {
    const r = matchTechnologies(base, 'Retail');
    expect(r.length).toBeGreaterThan(0);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].fitScore).toBeGreaterThanOrEqual(r[i].fitScore);
  });

  test('industry and stated challenges change the result', () => {
    const food = matchTechnologies({ ...base, productionChallenges: ['quality'] }, 'Food Processing');
    expect(food.some((x) => x.techId === 'quality')).toBe(true);
    const none = matchTechnologies(base, 'Food Processing');
    expect(none.some((x) => x.techId === 'quality')).toBe(false);
  });

  test('internet-dependent tools are penalised and warned when there is no internet', () => {
    const online = { ...base, connectivity: 'none', goals: ['online'] };
    const item = matchTechnologies(online).find((x) => x.techId === 'online-presence')!;
    expect(item.feasibility.warnings.join(' ')).toMatch(/internet/i);
    const good = matchTechnologies({ ...online, connectivity: 'reliable' }).find((x) => x.techId === 'online-presence')!;
    expect(good.fitScore).toBeGreaterThan(item.fitScore);
  });

  test('budget fit', () => {
    expect(budgetFit(5000, 'low')).toBe('within');
    expect(budgetFit(12000, 'low')).toBe('stretch');
    expect(budgetFit(60000, 'low')).toBe('beyond');
    expect(budgetFit(1, 'unknown')).toBe('unknown');
    expect(budgetFit(25000, 'low', 30000)).toBe('within');
    expect(budgetFit(25000, 'medium', 10000)).toBe('beyond');
  });

  test('guided food-processing drying assessment ranks cabinet dryer and flags budget/power constraints', () => {
    const dryingAnswers: AssessmentAnswers = {
      ...base,
      productionChallenges: ['quality'],
      budgetRange: 'medium',
      guided: {
        version: 1,
        product: 'Dried mango packs',
        process: 'Slice, sun-dry, and pack in batches',
        bottleneck: 'Inconsistent drying when rain or humidity hits',
        equipment: 'Sun-drying racks',
        capacity: { amount: 12, unit: 'kg', period: 'Batch' },
        availablePower: 'No mains power',
        workspace: 'Limited space',
        environmentalConditions: ['High humidity'],
        budgetPhp: 12000,
        followUps: []
      }
    };
    const matches = matchTechnologies(dryingAnswers, 'Food Processing');
    const dryer = matches.find((m) => m.techId === 'cabinet-dryer');
    expect(dryer).toBeDefined();
    expect(dryer!.feasibility.budget).toBe('beyond');
    const warningText = dryer!.feasibility.warnings.join(' ');
    expect(warningText).toMatch(/DOST SETUP/i);
    expect(warningText).toMatch(/No mains power/i);
    expect(warningText).toMatch(/Limited space/i);
  });

  test('always returns something, even for a very mature business', () => {
    const strong: AssessmentAnswers = { ...base, digitalMaturity: 5, inventoryManagement: 'software', accountingMethod: 'software', onlinePresence: 'ecommerce' };
    expect(matchTechnologies(strong).length).toBeGreaterThan(0);
  });

  test('readiness is 0–100', () => {
    expect(overallReadiness(base)).toBeGreaterThanOrEqual(0);
    expect(overallReadiness({ ...base, digitalMaturity: 5, inventoryManagement: 'software', accountingMethod: 'software', onlinePresence: 'ecommerce' })).toBeLessThanOrEqual(100);
  });

  test('pathway is ordered by phase, sequential in weeks, and skips rejected items', () => {
    const steps = buildPathway([
      { title: 'B', phase: 3, weeks: 2, prerequisites: '-', fitScore: 90, reviewStatus: 'pending' },
      { title: 'A', phase: 1, weeks: 4, prerequisites: '-', fitScore: 50, reviewStatus: 'approved' },
      { title: 'X', phase: 2, weeks: 3, prerequisites: '-', fitScore: 99, reviewStatus: 'rejected' }
    ]);
    expect(steps.map((s) => s.title)).toEqual(['A', 'B']);
    expect(steps[0]).toMatchObject({ startWeek: 1, endWeek: 4 });
    expect(steps[1]).toMatchObject({ startWeek: 5, endWeek: 6 });
  });
});

describe('knowledge retrieval', () => {
  const docs = [
    { title: 'Equipment support', source: 'Sample guide', content: 'Food processing equipment upgrades may be supported.\n\nTraining for staff is separate.' },
    { title: 'Packaging', source: 'Sample guide', content: 'Packaging and labelling standards for products.' }
  ];
  test('returns the relevant passage', () => {
    const top = rank('equipment for food processing', chunk(docs));
    expect(top[0].text).toMatch(/equipment upgrades/);
  });
  test('returns nothing when the question is unrelated (no guessing)', () => {
    expect(rank('how tall is mount apo', chunk(docs))).toEqual([]);
  });
});
