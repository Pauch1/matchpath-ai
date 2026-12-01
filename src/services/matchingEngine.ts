import type {
  AssessmentAnswers,
  BudgetFit,
  Feasibility,
  PathwayStep,
  TechnologyRecommendation
} from '../types/workspace';

/**
 * Rules-based technology matching, feasibility screening and pathway builder.
 *
 * NOTE: The catalog below is STARTER DATA. Costs are indicative planning ranges
 * (PHP) and must be replaced / validated against verified DOST technology
 * profiles before real use. Everything produced here is a recommendation that
 * DOST personnel review before it is treated as final.
 */

type Need = { score: number; reasons: string[] };

type CatalogItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  benefits: string[];
  costMin: number;
  costMax: number;
  needsInternet: boolean;
  minMaturity: number;
  phase: 1 | 2 | 3;
  weeks: number;
  prerequisites: string;
  infrastructure: string;
  skills: string;
  maintenance: string;
  industries?: string[];
  need: (a: AssessmentAnswers) => Need;
};

const none: Need = { score: 0, reasons: [] };

export const CATALOG: CatalogItem[] = [
  {
    id: 'digital-skills',
    title: 'Digital Skills and Readiness Training',
    category: 'Capacity Building',
    description:
      'Foundational training on digital records, online safety, productivity tools, and basic data practices.',
    benefits: ['Builds staff confidence', 'Supports later technology adoption', 'Reduces implementation friction'],
    costMin: 2000, costMax: 15000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 4,
    prerequisites: 'Willingness of owner and staff to attend sessions.',
    infrastructure: 'A smartphone or computer for hands-on practice.',
    skills: 'None required; this builds the skills.',
    maintenance: 'Periodic refresher sessions.',
    need: (a) =>
      a.digitalMaturity <= 2
        ? { score: 45, reasons: ['Your digital maturity rating suggests foundational support would help most first.'] }
        : none
  },
  {
    id: 'inventory',
    title: 'Digital Inventory Management',
    category: 'Operations',
    description: 'A simple inventory system for monitoring stock levels, product movement, and reorder points.',
    benefits: ['More accurate stock records', 'Faster inventory checks', 'Fewer stock-outs'],
    costMin: 3000, costMax: 40000, needsInternet: false, minMaturity: 2, phase: 2, weeks: 4,
    prerequisites: 'A basic product list with units and prices.',
    infrastructure: 'Smartphone, tablet or PC; barcode scanner is optional.',
    skills: 'Basic spreadsheet or app literacy.',
    maintenance: 'Regular stock updates and data backup.',
    industries: ['Retail', 'Food Processing', 'Manufacturing', 'Agriculture'],
    need: (a: AssessmentAnswers): Need =>
      a.inventoryManagement === 'software' || a.inventoryManagement === 'na' ? none : (() => {
        const reasons = [
          a.inventoryManagement === 'manual'
            ? 'You track inventory manually or on paper.'
            : 'You track inventory in spreadsheets, which are harder to keep accurate as you grow.'
        ];
        let score = a.inventoryManagement === 'manual' ? 40 : 28;
        if (a.productionChallenges.includes('inventory')) {
          score += 10;
          reasons.push('You listed inventory tracking as a challenge.');
        }
        return { score, reasons };
      })()
  },
  {
    id: 'bookkeeping',
    title: 'Digital Bookkeeping and Accounting',
    category: 'Finance',
    description: 'A digital bookkeeping solution for recording sales, expenses, and basic financial reports.',
    benefits: ['Organized financial records', 'Easier monthly summaries', 'Better visibility of expenses'],
    costMin: 0, costMax: 30000, needsInternet: false, minMaturity: 2, phase: 2, weeks: 3,
    prerequisites: 'Existing sales and expense records to migrate.',
    infrastructure: 'Smartphone or computer.',
    skills: 'Basic bookkeeping knowledge; short training recommended.',
    maintenance: 'Weekly entries; subscription or annual renewal for some tools.',
    need: (a: AssessmentAnswers): Need => {
      if (a.accountingMethod === 'software') return none;
      const reasons = [
        a.accountingMethod === 'manual'
          ? 'Your finances are recorded manually.'
          : 'Your finances are in spreadsheets, which can be error-prone.'
      ];
      let score = a.accountingMethod === 'manual' ? 40 : 25;
      if (a.productionChallenges.includes('records')) {
        score += 10;
        reasons.push('You listed managing records as a challenge.');
      }
      return { score, reasons };
    }
  },
  {
    id: 'online-presence',
    title: 'Business Page and Online Presence',
    category: 'Marketing',
    description:
      'A mobile-friendly business page with contact details, product information, and inquiry channels.',
    benefits: ['Easier customer discovery', 'Centralized business information', 'A foundation for online sales'],
    costMin: 0, costMax: 20000, needsInternet: true, minMaturity: 2, phase: 2, weeks: 3,
    prerequisites: 'Product photos and basic business information.',
    infrastructure: 'Reliable internet and a smartphone.',
    skills: 'Basic social media or web page editing.',
    maintenance: 'Regular posting and inquiry replies; domain/hosting renewal if a website is used.',
    need: (a: AssessmentAnswers): Need => {
      if (a.onlinePresence === 'website' || a.onlinePresence === 'ecommerce') return none;
      let score = a.onlinePresence === 'none' ? 38 : 22;
      const reasons = [
        a.onlinePresence === 'none'
          ? 'Your business reported having no online presence.'
          : 'You are on social media only, with no central business page.'
      ];
      if (a.productionChallenges.includes('marketing') || a.goals.includes('online') || a.goals.includes('sales')) {
        score += 12;
        reasons.push('Finding customers, growing sales or expanding online is one of your goals.');
      }
      return { score, reasons };
    }
  },
  {
    id: 'ecommerce',
    title: 'E-commerce Enablement',
    category: 'Sales',
    description:
      'An online product catalogue and order inquiry workflow that can be expanded to checkout later.',
    benefits: ['Additional customer channel', 'Convenient product browsing', 'Potential to reach new markets'],
    costMin: 5000, costMax: 60000, needsInternet: true, minMaturity: 3, phase: 3, weeks: 6,
    prerequisites: 'An established online presence and a delivery / payment arrangement.',
    infrastructure: 'Reliable internet, product photography, packaging and courier access.',
    skills: 'Order handling, customer service and basic digital payments.',
    maintenance: 'Daily order monitoring; platform fees and logistics costs.',
    industries: ['Retail', 'Food Processing', 'Agriculture', 'Manufacturing'],
    need: (a: AssessmentAnswers): Need => {
      if (a.onlinePresence === 'ecommerce') return none;
      if (!(a.goals.includes('online') || a.goals.includes('sales'))) return none;
      return { score: 30, reasons: ['You want to expand online or increase sales and do not yet have an e-commerce channel.'] };
    }
  },
  {
    id: 'quality',
    title: 'Quality Monitoring Tools',
    category: 'Production',
    description: 'Digital checklists and production logs to record quality checks and recurring defects.',
    benefits: ['Consistent quality records', 'Easier issue tracking', 'Better process visibility'],
    costMin: 2000, costMax: 35000, needsInternet: false, minMaturity: 2, phase: 2, weeks: 4,
    prerequisites: 'Defined quality standards or product specifications.',
    infrastructure: 'Tablet or phone for checklists; measuring tools if applicable.',
    skills: 'Staff trained on the checklist routine.',
    maintenance: 'Daily logging and monthly review.',
    industries: ['Food Processing', 'Manufacturing', 'Agriculture'],
    need: (a: AssessmentAnswers): Need => {
      let score = 0;
      const reasons: string[] = [];
      if (a.productionChallenges.includes('quality')) {
        score += 40;
        reasons.push('You identified product or service quality as a challenge.');
      }
      if (a.goals.includes('quality')) {
        score += 10;
        reasons.push('Improving quality is one of your goals.');
      }
      return { score, reasons };
    }
  },
  {
    id: 'process-review',
    title: 'Process Improvement and Equipment Assessment',
    category: 'Productivity',
    description:
      'A guided technical review of repetitive or slow tasks to identify practical process changes or equipment upgrades. Suitable for referral to a DOST technical expert and, where applicable, screening for DOST SETUP.',
    benefits: ['Less repetitive manual work', 'More consistent processes', 'Potential time and waste savings'],
    costMin: 0, costMax: 100000, needsInternet: false, minMaturity: 1, phase: 3, weeks: 8,
    prerequisites: 'Documented current process and production volumes.',
    infrastructure: 'Depends on the findings of the technical assessment.',
    skills: 'Operators able to adopt revised procedures or new equipment.',
    maintenance: 'Depends on the equipment recommended.',
    industries: ['Food Processing', 'Manufacturing', 'Agriculture'],
    need: (a: AssessmentAnswers): Need => {
      let score = 0;
      const reasons: string[] = [];
      if (a.productionChallenges.includes('slow')) {
        score += 40;
        reasons.push('You identified slow or repetitive processes as a challenge.');
      }
      if (a.goals.includes('productivity')) {
        score += 10;
        reasons.push('Improving productivity is one of your goals.');
      }
      return { score, reasons };
    }
  },
  {
    id: 'data-insights',
    title: 'Business Data and Reporting',
    category: 'Analytics',
    description: 'Simple dashboards that turn sales and inventory records into usable business insights.',
    benefits: ['Data-based decisions', 'Spot best-selling products', 'Track growth'],
    costMin: 0, costMax: 25000, needsInternet: false, minMaturity: 3, phase: 3, weeks: 4,
    prerequisites: 'Consistent digital sales or inventory records.',
    infrastructure: 'Computer or tablet.',
    skills: 'Comfort reading simple charts.',
    maintenance: 'Monthly data review.',
    need: (a) =>
      a.goals.includes('data') && a.digitalMaturity >= 3
        ? { score: 35, reasons: ['Improving business data is a goal and your records are ready to build on.'] }
        : none
  },
  {
    id: 'cyber-backup',
    title: 'Cybersecurity and Data Backup Review',
    category: 'Security',
    description: 'A basic review of account security, access controls, device updates, and data backup practices.',
    benefits: ['Improved account protection', 'Better recovery readiness', 'More reliable business records'],
    costMin: 0, costMax: 10000, needsInternet: false, minMaturity: 1, phase: 3, weeks: 2,
    prerequisites: 'List of business accounts and devices.',
    infrastructure: 'Existing devices; optional external drive or cloud storage.',
    skills: 'Basic device and account management.',
    maintenance: 'Quarterly review.',
    need: (a: AssessmentAnswers): Need =>
      a.digitalMaturity >= 4
        ? { score: 25, reasons: ['Your digital baseline is strong; protecting systems and data is a useful next step.'] }
        : none
  },
  {
    id: 'cabinet-dryer',
    title: 'Mechanical Cabinet Dryer',
    category: 'Food Processing Equipment',
    description:
      'Enclosed heated-air cabinet dryer with controlled temperature and airflow for consistent batch drying independent of rain or humidity.',
    benefits: ['Consistent moisture content across batches', 'Protected from rain, dust, and pests', 'Shorter, predictable drying cycles'],
    costMin: 25000, costMax: 85000, needsInternet: false, minMaturity: 1, phase: 2, weeks: 6,
    prerequisites: 'Confirmed batch volume, moisture target, and electrical supply check.',
    infrastructure: 'Dedicated indoor space with single-phase or 3-phase supply and exhaust ventilation.',
    skills: 'Basic tray loading, temperature monitoring, and sanitation routine.',
    maintenance: 'Clean trays after every batch; periodic fan, heater, and thermostat inspection.',
    industries: ['Food Processing', 'Agriculture'],
    need: (a: AssessmentAnswers): Need => {
      const guided = a.guided;
      if (!guided) return none;
      const text = [guided.product, guided.process, guided.bottleneck, guided.equipment].join(' ').toLowerCase();
      if (!/\b(dry|drying|dried|sun[- ]?dry|dehydrat|moisture)\b/.test(text)) return none;
      const reasons = ['Your current process or bottleneck involves drying consistency.'];
      let score = 42;
      if (guided.environmentalConditions.some((c) => /humidity|rain/i.test(c))) {
        score += 8;
        reasons.push('Site humidity or rain directly impacts open-air drying.');
      }
      return { score, reasons };
    }
  },
  {
    id: 'vacuum-packaging',
    title: 'Vacuum Sealer and Food-Grade Packaging Unit',
    category: 'Packaging Equipment',
    description:
      'Commercial tabletop vacuum or impulse sealer with moisture-barrier pouches to extend shelf life and meet retail labeling readiness.',
    benefits: ['Longer product shelf life', 'Reduced spoilage in humid storage', 'Retail-ready seal consistency'],
    costMin: 8000, costMax: 35000, needsInternet: false, minMaturity: 1, phase: 2, weeks: 4,
    prerequisites: 'Food-grade pouch sizing and FDA/BFAD labeling checklist.',
    infrastructure: 'Clean dry packing table and standard 220V outlet.',
    skills: 'Short operator training on seal timing and pouch inspection.',
    maintenance: 'Wipe seal bar daily; replace Teflon tape and silicone strip periodically.',
    industries: ['Food Processing', 'Agriculture', 'Manufacturing'],
    need: (a: AssessmentAnswers): Need => {
      const guided = a.guided;
      if (!guided) return none;
      const text = [guided.product, guided.process, guided.bottleneck, guided.equipment].join(' ').toLowerCase();
      if (!/\b(pack|packaging|seal|sealer|shelf[- ]?life|spoil|spoilage|label)\b/.test(text)) return none;
      return {
        score: 40,
        reasons: ['Your workflow mentions packaging, sealing, or shelf-life consistency.']
      };
    }
  },
  {
    id: 'food-mill',
    title: 'Multi-Commodity Food Mill / Pulverizer',
    category: 'Food Processing Equipment',
    description:
      'Stainless-steel grinder or pulverizer for turning dried root crops, spices, or grains into uniform flour or powder.',
    benefits: ['Uniform particle size', 'Much faster batch turnaround than manual pounding', 'Higher value-added output'],
    costMin: 18000, costMax: 75000, needsInternet: false, minMaturity: 1, phase: 2, weeks: 6,
    prerequisites: 'Consistent raw-material dryness (<10–12% moisture) before milling.',
    infrastructure: 'Dedicated clean processing corner, stable power supply, and dust control.',
    skills: 'Safe feed-rate control, screen changes, and dry-cleaning protocol.',
    maintenance: 'Clean chamber and screens after each run; check bearings and belts monthly.',
    industries: ['Food Processing', 'Agriculture'],
    need: (a: AssessmentAnswers): Need => {
      const guided = a.guided;
      if (!guided) return none;
      const text = [guided.product, guided.process, guided.bottleneck, guided.equipment].join(' ').toLowerCase();
      if (!/\b(mill|milling|grind|grinding|pulveriz|powder|flour|crush)\b/.test(text)) return none;
      return {
        score: 40,
        reasons: ['Your process or bottleneck describes grinding, milling, or powder processing.']
      };
    }
  }
];

export const phaseLabel = (p: 1 | 2 | 3): string =>
  p === 1 ? 'Phase 1 · Foundation' : p === 2 ? 'Phase 2 · Core tools' : 'Phase 3 · Growth';

const BUDGET_CEILING: Record<string, number | null> = {
  low: 10000,
  medium: 50000,
  high: 200000,
  unknown: null
};

export function budgetFit(costMin: number, budgetRange: string, budgetPhp?: number | null): BudgetFit {
  if (typeof budgetPhp === 'number' && Number.isFinite(budgetPhp) && budgetPhp >= 0) {
    if (costMin <= budgetPhp) return 'within';
    if (costMin <= budgetPhp * 1.5) return 'stretch';
    return 'beyond';
  }
  const ceiling = BUDGET_CEILING[budgetRange] ?? null;
  if (ceiling === null) return 'unknown';
  if (costMin <= ceiling) return 'within';
  if (costMin <= ceiling * 1.5) return 'stretch';
  return 'beyond';
}

const peso = (n: number) => '₱' + n.toLocaleString('en-PH');
const costLabel = (min: number, max: number) =>
  min === 0 ? `Up to ${peso(max)} (indicative)` : `${peso(min)} – ${peso(max)} (indicative)`;

export type MatchResult = Omit<
  TechnologyRecommendation,
  'id' | 'ownerUid' | 'assessmentId' | 'createdAt' | 'reviewStatus'
>;

export function matchTechnologies(answers: AssessmentAnswers, industry = ''): MatchResult[] {
  const results: MatchResult[] = [];

  for (const item of CATALOG) {
    const need = item.need(answers);
    if (need.score <= 0) continue;

    const reasons = [...need.reasons];
    const warnings: string[] = [];
    let score = need.score; // 0–50

    // Industry relevance (0–10)
    if (item.industries?.includes(industry)) {
      score += 10;
      reasons.push(`Commonly relevant to the ${industry} sector.`);
    } else if (!item.industries) {
      score += 5;
    }

    // Readiness (0–20): maturity and connectivity
    let readiness = 20;
    if (answers.digitalMaturity < item.minMaturity) {
      readiness -= 8;
      warnings.push('Your current digital maturity is below what this tool normally needs; start with training.');
    }
    if (item.needsInternet) {
      if (answers.connectivity === 'none') {
        readiness -= 20;
        warnings.push('This needs internet access, which you reported not having.');
      } else if (answers.connectivity === 'limited') {
        readiness -= 8;
        warnings.push('Your limited or unreliable internet may affect this tool.');
      }
    }
    score += Math.max(0, readiness);

    // Budget (0–20)
    const fit = budgetFit(item.costMin, answers.budgetRange, answers.guided?.budgetPhp);
    score += fit === 'within' ? 20 : fit === 'unknown' ? 10 : fit === 'stretch' ? 8 : 0;
    if (fit === 'stretch') warnings.push('Likely above your stated budget; consider phasing or DOST SETUP support.');
    if (fit === 'beyond') warnings.push('Beyond your stated budget; explore DOST SETUP or financing before committing.');
    if (fit === 'unknown') warnings.push('Budget not yet determined; confirm costs before committing.');

    // Site, utility, and environmental feasibility checks when guided assessment details exist
    if (answers.guided && item.costMin >= 8000) {
      const power = answers.guided.availablePower;
      if (/no mains power/i.test(power)) {
        score -= 5;
        warnings.push('No mains power reported; verify solar/hybrid or generator sizing before selecting powered equipment.');
      } else if (/unreliable|not verified/i.test(power)) {
        score -= 3;
        warnings.push(`Site power needs verification (${power}) to avoid equipment damage or downtime.`);
      }
      const space = answers.guided.workspace;
      if (/limited space|not yet confirmed|no physical setup/i.test(space)) {
        warnings.push(`Check physical installation clearance and ventilation (${space}).`);
      }
      if (answers.guided.environmentalConditions.some((c) => /flooding/i.test(c))) {
        warnings.push('Protect electrical controls and raised platforms against heavy rain or flooding.');
      }
      if (answers.guided.environmentalConditions.some((c) => /limited water/i.test(c))) {
        warnings.push('Confirm sanitation water supply needed for food-grade cleaning between batches.');
      }
    }

    const fitScore = Math.max(0, Math.min(100, Math.round(score)));
    const feasibility: Feasibility = {
      budget: fit,
      infrastructure: item.infrastructure,
      skills: item.skills,
      maintenance: item.maintenance,
      warnings
    };

    results.push({
      techId: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      benefits: item.benefits,
      reasons,
      priority: fitScore >= 70 ? 'High' : fitScore >= 50 ? 'Medium' : 'Low',
      fitScore,
      phase: item.phase,
      weeks: item.weeks,
      prerequisites: item.prerequisites,
      costMin: item.costMin,
      costMax: item.costMax,
      estimatedCost: costLabel(item.costMin, item.costMax),
      feasibility
    });
  }

  if (results.length === 0) {
    const fallback = CATALOG.find((c) => c.id === 'cyber-backup')!;
    return [
          {
            techId: fallback.id, title: fallback.title, category: fallback.category,
            description: fallback.description, benefits: fallback.benefits,
            reasons: ['No major gaps were detected; protecting systems and data is a sensible next step.'],
            priority: 'Low', fitScore: 40, phase: fallback.phase, weeks: fallback.weeks,
            prerequisites: fallback.prerequisites, costMin: fallback.costMin, costMax: fallback.costMax,
            estimatedCost: costLabel(fallback.costMin, fallback.costMax),
            feasibility: {
              budget: budgetFit(fallback.costMin, answers.budgetRange),
              infrastructure: fallback.infrastructure, skills: fallback.skills,
              maintenance: fallback.maintenance, warnings: []
            }
          }
        ];
  }

  return results.sort((x, y) => y.fitScore - x.fitScore).slice(0, 8);
}

export function overallReadiness(a: AssessmentAnswers): number {
  const values = [
    a.digitalMaturity,
    a.inventoryManagement === 'software' ? 5 : a.inventoryManagement === 'spreadsheet' ? 3 : 2,
    a.accountingMethod === 'software' ? 5 : a.accountingMethod === 'spreadsheet' ? 3 : 2,
    a.onlinePresence === 'ecommerce' ? 5 : a.onlinePresence === 'website' ? 4 : a.onlinePresence === 'social' ? 3 : 1,
    a.connectivity === 'reliable' ? 5 : a.connectivity === 'limited' ? 3 : 1
  ];
  return Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 20);
}

/** Builds an ordered, timeline-based pathway from recommendations (rejected items are skipped). */
export function buildPathway(
  recs: Pick<TechnologyRecommendation, 'title' | 'phase' | 'weeks' | 'prerequisites' | 'fitScore' | 'reviewStatus'>[]
): PathwayStep[] {
  const active = recs
    .filter((r) => r.reviewStatus !== 'rejected')
    .sort((a, b) => a.phase - b.phase || b.fitScore - a.fitScore);

  const steps: PathwayStep[] = [];
  let cursor = 1;
  for (const r of active) {
    steps.push({
      phase: r.phase,
      phaseLabel: phaseLabel(r.phase),
      title: r.title,
      detail: `Prerequisite: ${r.prerequisites}`,
      startWeek: cursor,
      endWeek: cursor + r.weeks - 1
    });
    cursor += r.weeks;
  }
  return steps;
}
