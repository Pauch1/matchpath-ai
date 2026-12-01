import type { Page } from '@playwright/test';

type Role = 'msme' | 'dost' | 'admin' | 'expert';
type Scenario = 'normal' | 'empty' | 'error';

export async function useWorkspaceFixture(
  page: Page,
  role: Role,
  scenario: Scenario = 'normal',
  waitForData = false
): Promise<void> {
  const roleAccount = { uid: 'fixture-user', fullName: 'Test Member', organization: 'Demo Organization', email: 'member@example.test', role, status: 'active' };
  const business = { id: 'business-1', businessName: 'Morning Harvest', ownerName: 'Test Member', industry: 'Food Processing', employeeCount: 9, address: 'Calapan', email: 'farm@example.test', annualRevenueRange: 'Below ₱300,000' };
  const assessment = { id: 'assessment-1', businessName: business.businessName, industry: business.industry, overallScore: 65, answers: { digitalMaturity: 2, budgetRange: 'medium', connectivity: 'reliable', productionChallenges: ['quality'], guided: { version: 1, product: 'Dried mango',
    process: 'Slice, dry and pack in batches', bottleneck: 'Drying consistency', equipment: 'Sun-drying racks',
    capacity: {amount: 12, unit: 'kg', period: 'Batch'}, budgetPhp: 42000, availablePower: 'Standard outlet available',
    workspace: 'Shared workspace', environmentalConditions: ['High humidity'], followUps: [] } } };
  const match = { id: 'match-1', assessmentId: assessment.id, title: 'Cabinet dryer', category: 'Food processing', priority: 'High', estimatedCost: '₱20,000–₱45,000', fitScore: 88, reviewStatus: 'pending', reasons: ['Consistent drying'], benefits: ['Less product waste'], description: 'Control the drying temperature.', feasibility: { budget: 'within', infrastructure: 'Check power and space', skills: 'Train operators', maintenance: 'Clean trays after use', warnings: ['Verify the electrical supply'] } };
  const expertCase = { id: 'case-1', title: 'Drying process consultation', businessName: business.businessName, category: 'Food processing', status: 'pending', notes: '', description: 'Check current drying practices.', expertUid: roleAccount.uid };
  const summary = { businessCount: 1, assessmentCount: 1, recommendationCount: 1, pendingReviews: 1, approvedReviews: 0, caseCount: 1, openCases: 1, averageScore: 65, industries: { 'Food Processing': 1 } };

  function service(result: unknown) {
    if (scenario === 'error') return 'async () => { throw new Error("The fixture workspace is unavailable."); }';
    const wait = waitForData ? 'await new Promise((resolve) => { window.addEventListener("matchpath-fixture-ready", resolve, { once: true }); });' : '';
    return 'async () => { ' + wait + ' return ' + JSON.stringify(result) + '; }';
  }

  const data = <T,>(value: T) => scenario === 'empty' ? [] : [value];
  const modules = {
    apiClient:
      'export const auth = { currentUser: { uid: "fixture-user", email: "member@example.test", getIdToken: async () => "fixture-id-token" }, authStateReady: async () => {} }; export class ApiError extends Error {}; export const apiRequest = async () => ({}); export const setSession = () => {}; export const clearSession = () => {}; export const getCachedProfile = () => null; export const getSessionToken = () => "fixture-id-token";',
    authService: [
      'const profile = ' + JSON.stringify(roleAccount),
      'export const getCurrentProfile = async () => profile',
      'export const getUserProfile = async () => profile',
      'export const logoutUser = async () => {}',
      'export const loginUser = async () => profile',
      'export const resetPassword = async () => {}',
      'export const registerUser = async () => profile'
    ].join(';\n'),
    workspaceService: [
      'export const asError = (error) => error.message',
      'export const getBusinessProfile = ' + service(scenario === 'empty' ? null : business),
      'export const getMyAssessments = ' + (scenario === 'normal'
        ? 'async () => [{ ...' + JSON.stringify(assessment) + ', answers: window.fixtureSubmittedAssessment ?? ' + JSON.stringify(assessment.answers) + ' }]'
        : service(data(assessment))),
      'export const getMyRecommendations = ' + service(data(match)),
      'export const getReportSummary = ' + service(summary),
      'export const getExpertCases = async () => (' + JSON.stringify(data(expertCase)) + ').map((entry) => ({ ...entry, updatedAt: new Date("2026-11-30T03:00:00Z") }))',
      'export const getMyCases = ' + service(data({ ...expertCase, updatedAt: '2026-11-30T03:00:00Z' })),
      'export const updateExpertCase = async () => {}',
      'export const submitAssessment = async (answers) => { window.fixtureSubmittedAssessment = answers; return "assessment-1"; }',
      'export const saveBusinessProfile = async () => {}',
      'export const generateTechnologyMatches = ' + service(data(match))
    ].join(';\n'),
    staffService: [
      'export const listBusinesses = ' + service(scenario === 'empty' ? [] : [business, { ...business, id: 'business-2', businessName: 'Workshop Two', employeeCount: 15 }]),
      'export const listAssessments = ' + service(data(assessment)),
      'export const listRecommendations = ' + service(data(match)),
      'export const listCases = ' + service(data(expertCase)),
      'export const listUsersByRole = ' + service(data(roleAccount)),
      'export const reviewRecommendation = async () => {}',
      'export const updateUserAccess = async () => {}',
      'export const createCase = async () => {}'
    ].join(';\n'),
    knowledgeService: [
      'export const listDirectory = ' + service(data({ id: 'directory-1', name: 'Processing Lab', organization: 'Demo State University', location: 'Mindoro', type: 'institution', verified: true, expertise: ['Drying', 'Product quality'], contact: 'lab@example.test' })),
      'export const listKnowledge = ' + service([]),
      'export const askAssistant = ' + service({ mode: 'deepseek', grounded: true, answer: 'Verify the dryer capacity before purchase. [1]', sources: [{ title: 'Food processing guide', source: 'Demo reference', excerpt: 'Measure the batch volume before selecting equipment.' }] }),
      'export const addKnowledge = async () => {}',
      'export const addDirectoryEntry = async () => {}'
    ].join(';\n')
  };
  await page.route(/\/src\/services\/(apiClient|authService|workspaceService|staffService|knowledgeService)\.ts(?:\?|$)/, async (route) => {
    const file = new URL(route.request().url()).pathname.split('/').at(-1)?.replace('.ts', '') as keyof typeof modules;
    await route.fulfill({ contentType: 'application/javascript', body: modules[file] });
  });
}
