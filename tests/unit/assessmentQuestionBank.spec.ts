import { describe, expect, it } from 'vitest';

import { getAssessmentQuestions } from '@/services/assessmentQuestionBank';

describe('guided assessment question bank', () => {
  it.each([
    'Food Processing',
    'Agriculture',
    'Manufacturing',
    'Retail',
    'Tourism and Hospitality',
    'Information Technology',
    'Services',
    'Other',
  ])('provides three industry-specific questions for %s', (industry) => {
    const questions = getAssessmentQuestions(industry, []);
    expect(questions).toHaveLength(3);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(3);
    expect(questions.every(({ question, reason }) => question.endsWith('?') && reason.length > 0)).toBe(true);
    if (industry !== 'Other') expect(questions).not.toEqual(getAssessmentQuestions('Other', []));
  });

  it('asks about climate in relevant sectors', () => {
    expect(getAssessmentQuestions('Food Processing', []).some(({ question }) => /humidity/.test(question))).toBe(true);
    expect(getAssessmentQuestions('Information Technology', []).some(({ question }) => /humidity|rain/.test(question))).toBe(false);
  });

  it('adds at most two stable challenge questions regardless of selection order', () => {
    const questions = getAssessmentQuestions('Retail', ['inventory', 'slow', 'quality', 'quality']);
    expect(questions.map(({ id }) => id)).toEqual([
      'retail-peak-sales',
      'retail-sales-channels',
      'retail-stock-conditions',
      'challenge-quality-pattern',
      'challenge-slow-delay',
    ]);
    expect(getAssessmentQuestions('Retail', ['quality', 'inventory', 'slow'])).toEqual(questions);
  });

  it('normalizes existing industry labels and handles missing or unknown industry data', () => {
    expect(getAssessmentQuestions('  FOOD   Processing ', [])).toEqual(getAssessmentQuestions('Food Processing', []));
    expect(getAssessmentQuestions('', ['unknown'])).toEqual(getAssessmentQuestions('Other', []));
    expect(getAssessmentQuestions('constructor', [])).toEqual(getAssessmentQuestions('Other', []));
  });
});
