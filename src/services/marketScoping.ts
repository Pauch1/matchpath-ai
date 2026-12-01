import type {
  AssessmentRecord,
  AssistanceNeedType,
  BusinessImpactEstimate,
  BusinessProfile,
  BusinessSectorLabel,
  CandidateProgramRoute,
  CaseDecisionAnalytics,
  HistoricalDostCase,
  InterventionType,
  MarketResearchBrief,
  MarketScopeFilters,
  ReadinessCheckItem,
  ReadinessDimension,
  ReferralTier,
  ScopedSupplierMatch,
  SetupApplication,
  SourcingLead,
  TechnicalClassification,
  TechnicalDomainLabel,
  VerifiedSupplierRating
} from '../types/workspace';

export const BUSINESS_SECTORS: readonly BusinessSectorLabel[] = [
  'Food processing',
  'Beverage manufacturing',
  'Crop and livestock production',
  'Fisheries and aquaculture',
  'Wood products and furniture',
  'Fabricated metals and machinery',
  'Gifts and crafts',
  'ICT and electronics',
  'Health and pharmaceuticals',
  'Other regional priority',
  'Needs classification'
];

export const TECHNICAL_DOMAINS: readonly TechnicalDomainLabel[] = [
  'Processing and preservation',
  'Packaging and labeling',
  'Woodworking',
  'Metals and fabrication',
  'Digital operations',
  'Lab testing and quality',
  'Intellectual property',
  'Utilities and resource efficiency',
  'Needs classification'
];

export const INTERVENTION_TYPES: readonly InterventionType[] = [
  'Equipment or process upgrade',
  'Skills or productivity support',
  'Laboratory testing',
  'Packaging support',
  'Specialist assessment'
];

export const REFERRAL_TIERS: readonly ReferralTier[] = ['PSTO', 'Cross-Province', 'Regional', 'National'];

/**
 * Verified public sourcing leads checked December 1, 2026 (aligned with
 * docs/COACH_ALIGNMENT_REVIEW.md). A null price indicates pricing requires a
 * written supplier quotation; equal min/max indicates a single published price.
 * `kind: 'service'` items (e.g., DOST-MIMAROPA RSTL) are tracked as service
 * referrals outside the 3-equipment-quotation count.
 */
export const VERIFIED_SOURCING_LEADS: readonly SourcingLead[] = [
  {
    id: 'binzap-fdt-10',
    kind: 'equipment',
    supplier: 'BINZAP / Birman Industrial Equipment',
    model: 'FDT-10',
    category: 'Food drying',
    domains: ['Processing and preservation'],
    keywords: [
      'dry', 'dryer', 'dehydrat', 'mango', 'mangga', 'fruit', 'prutas', 'chips', 'food', 'pagkain',
      'moisture', 'halumigmig', 'humid', 'rain', 'ulan', 'maulan', 'spoil', 'panis', 'pinatuyo',
      'pagpapatuyo', 'pagkatuyo', 'bilad', 'biladan', 'tuyo'
    ],
    base: 'Quezon City, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs:
      '10 trays; vendor-rated 11–12.5 kg; 220 V / 60 Hz; 1 kW. Confirm whether capacity applies to the owner’s product and loading.',
    delivery: 'Pickup, courier and cargo options published. Destination-specific MIMAROPA freight and commissioning unconfirmed.',
    warrantyAndSupport: 'Written warranty and island field service unpublished.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: ['https://www.binzap.com/dehydrator', 'https://www.binzap.com/contact-us'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'bne-bne-dry-01',
    kind: 'equipment',
    supplier: 'Buy N Earn',
    model: 'BNE-DRY-01',
    category: 'Food drying',
    domains: ['Processing and preservation'],
    keywords: [
      'dry', 'dryer', 'cabinet', 'dehydrat', 'mango', 'mangga', 'fruit', 'prutas', 'food', 'pagkain',
      'batch', 'humid', 'halumigmig', 'rain', 'maulan', 'tray', 'pinatuyo', 'pagpapatuyo', 'pagkatuyo', 'bilad'
    ],
    base: 'Tondo, Manila, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs: '15 trays, 220 V single-phase, 6 kW heater. Confirm circuit capacity and available power with a qualified reviewer.',
    delivery: 'Confirm freight, commissioning and on-site repair for the destination.',
    warrantyAndSupport:
      'Supplier advertises commissioning, service technicians and spare parts. Model warranty and island coverage unpublished.',
    documentedProvincialCoverage: false,
    publishedWarranty: false,
    sources: [
      'https://bne.com.ph/product/cabinet-dryer/',
      'https://bne.com.ph/contact-details/',
      'https://bne.com.ph/aboutus/'
    ],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'autopropack-j-v006',
    kind: 'equipment',
    supplier: 'Autopropack Systems Corp. / Jaw Feng',
    model: 'J-V006',
    category: 'Vacuum packaging',
    domains: ['Packaging and labeling', 'Processing and preservation'],
    keywords: [
      'vacuum', 'pack', 'pouch', 'seal', 'shelf life', 'food', 'pagkain', 'spoil', 'panis', 'label',
      'mango', 'mangga', 'chips', 'balot', 'babalot', 'pagbabalot', 'selyo', 'supot', 'tatak'
    ],
    base: 'Las Piñas, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs: 'Single-chamber vacuum packaging unit.',
    delivery: 'Supplier advertises nationwide logistics and on-site installation. Confirm island freight, schedule and charges.',
    warrantyAndSupport:
      'Local warranty and technical after-sales advertised. Confirm coverage duration and parts turnaround in writing.',
    documentedProvincialCoverage: true,
    publishedWarranty: true,
    sources: ['https://foodprocessingmachines.com.ph/product/single-double-vacuum-chamber-packaging-machine'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'macdesign-ebm180',
    kind: 'equipment',
    supplier: 'Macdesign / KLEBEN',
    model: 'EBM180',
    category: 'Modular furniture edge banding',
    domains: ['Woodworking'],
    keywords: [
      'edge band', 'banding', 'modular', 'kitchen', 'kusina', 'cabinet', 'kabinet', 'furniture', 'muwebles',
      'wood', 'kahoy', 'board', 'pvc', 'carpentry', 'karpinterya'
    ],
    base: 'Malate, Manila, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs: '220 V, 1,020 W compact edge bander for straight and irregular edges. Confirm workshop throughput and duty cycle.',
    delivery: 'MIMAROPA freight and commissioning unpublished.',
    warrantyAndSupport: 'Warranty, on-island repair and parts availability unpublished.',
    documentedProvincialCoverage: false,
    publishedWarranty: false,
    sources: ['https://www.macdesign.com.ph/product-page/edge-banding-machine'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'photolock-cmh1309-b-a',
    kind: 'equipment',
    supplier: 'Photolock / CUYI',
    model: 'CMH1309-B-A',
    category: 'CO₂ signage cutting and engraving',
    domains: ['Metals and fabrication'],
    keywords: [
      'co2', 'laser', 'sign', 'signage', 'karatula', 'decal', 'sticker', 'acrylic', 'engrav', 'ukit',
      'cut', 'putol', 'print', 'advertis'
    ],
    base: 'Santa Cruz, Manila, NCR',
    pricePhp: { min: 358000, max: 358000, basis: 'published_sale_price' },
    specs:
      '150 W optical output, 1,300 × 900 mm work area; check material, ventilation, work area and full electrical load.',
    delivery:
      'Metro Manila pickup and local courier; provincial cargo advertised. Confirm destination, charges and delivery terms.',
    warrantyAndSupport: 'Model warranty and local commissioning terms unpublished.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: ['https://photolock.ph/products/co2-laser-machine'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'precision-30w-fiber-marker',
    kind: 'equipment',
    supplier: 'Precision Laser Machine Engravers',
    model: '30 W fiber laser marker',
    category: 'Fiber laser marking',
    domains: ['Metals and fabrication'],
    keywords: ['fiber', 'laser', 'metal', 'bakal', 'mark', 'engrav', 'ukit', 'signage', 'karatula', 'decal', 'fabricat', 'stainless'],
    base: 'Quezon City, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs: '150 × 150 mm work area for marking. A sheet-cutting requirement needs a different equipment category.',
    delivery: 'Free Metro Manila delivery advertised. MIMAROPA delivery and field service unconfirmed.',
    warrantyAndSupport:
      'One-year warranty, operator training and after-sales support advertised; verify written coverage and repair turnaround.',
    documentedProvincialCoverage: false,
    publishedWarranty: true,
    sources: ['https://precisionlasermachines.com/products.html', 'https://precisionlasermachines.com/contact.html'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'kwikpos-single-screen',
    kind: 'equipment',
    supplier: 'KwikPOS',
    model: 'Single Screen POS hardware package',
    category: 'Digital operations / POS',
    domains: ['Digital operations'],
    keywords: [
      'pos', 'point of sale', 'cashier', 'kaha', 'receipt', 'resibo', 'inventory', 'imbentaryo',
      'retail', 'tindahan', 'store', 'sales', 'benta', 'checkout', 'digital'
    ],
    base: 'Quezon City, NCR',
    pricePhp: { min: 58000, max: 58000, basis: 'published_hardware_package' },
    specs:
      'First-store software bundle separately listed at ₱70,500. Compare inclusions and recurring licensing before ranking total cost.',
    delivery: 'Nationwide hardware shipping advertised. Confirm municipal delivery, onsite setup and charges.',
    warrantyAndSupport: 'One-year hardware warranty and three months of software support published for the package.',
    documentedProvincialCoverage: true,
    publishedWarranty: true,
    sources: [
      'https://www.kwikpos.ph/pages/single-screen-pos',
      'https://www.kwikpos.ph/pages/contact',
      'https://www.kwikpos.ph/collections/pos-machines'
    ],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'itdi-food-grade-pouches',
    kind: 'material',
    supplier: 'DOST-ITDI Packaging Technology Division & Accredited Pouch Converters',
    model: 'Food-grade moisture-barrier laminated pouches & FDA-compliant label stock',
    category: 'Packaging materials & consumables',
    domains: ['Packaging and labeling', 'Processing and preservation'],
    keywords: [
      'pouch', 'packag', 'balot', 'babalot', 'pagbabalot', 'supot', 'label', 'tatak', 'food', 'pagkain',
      'mango', 'mangga', 'chips', 'moisture', 'halumigmig', 'shelf life', 'foil', 'material', 'fda'
    ],
    base: 'Taguig, NCR / DOST-MIMAROPA Referral',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs:
      'PET/PE or foil-laminated moisture-barrier stand-up pouches and FDA-compliant nutrition/label layout guidance.',
    delivery: 'Packaging design consultation via PSTO/ITDI; confirm minimum order quantity and provincial courier freight.',
    warrantyAndSupport: 'Consumable packaging material — request food-grade migration/FDA compliance specs per batch.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: ['https://dost.gov.ph/products-and-services/regional-offices-s-t-services.html'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  },
  {
    id: 'dost-mimaropa-rstl',
    kind: 'service',
    supplier: 'DOST-MIMAROPA RSTL / OneLab',
    model: 'Food microbiology and physico-chemical testing',
    category: 'Laboratory testing referral',
    domains: ['Lab testing and quality', 'Processing and preservation', 'Packaging and labeling'],
    keywords: ['lab', 'test', 'rstl', 'onelab', 'ph', 'moisture', 'microb', 'shelf life', 'fda', 'food', 'quality', 'nutrition'],
    base: 'Puerto Princesa, Palawan',
    pricePhp: { min: null, max: null, basis: 'current_fee_to_confirm' },
    specs:
      'Historical published fees were ₱400 for moisture and ₱550 for aerobic plate count per sample. Confirm current scope, method and fees.',
    delivery: 'Sample drop-off or OneLab referral. Confirm handoff, packaging and cold chain when required.',
    warrantyAndSupport:
      'Equipment warranty does not apply. Confirm sample requirements and estimated report release with the lab.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: [
      'https://region4b.dost.gov.ph/rstl/',
      'https://region4b.dost.gov.ph/wp-content/uploads/2016/10/RSTL-Schedule-of-Fees.pdf#page=1',
      'https://region4b.dost.gov.ph/wp-content/uploads/2016/10/RSTL-Schedule-of-Fees.pdf#page=2',
      'https://web.onelab.ph/'
    ],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads'
  }
];

function collectText(profile?: Partial<BusinessProfile> | null, assessment?: Partial<AssessmentRecord> | null): string {
  const g = assessment?.answers?.guided;
  return [
    profile?.industry,
    profile?.description,
    assessment?.industry,
    g?.product,
    g?.process,
    g?.bottleneck,
    g?.equipment,
    g?.availablePower,
    g?.workspace,
    ...(g?.environmentalConditions ?? []),
    ...(g?.followUps ?? []).map((f) => `${f.question} ${f.answer}`),
    ...(assessment?.answers?.productionChallenges ?? []),
    ...(assessment?.answers?.goals ?? [])
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function inferBusinessSector(
  profile?: Partial<BusinessProfile> | null,
  assessment?: Partial<AssessmentRecord> | null
): { sector: BusinessSectorLabel; evidence: string; needsRegionalValidation: boolean } {
  const industryRaw = `${profile?.industry || assessment?.industry || ''}`.trim();
  const industry = industryRaw.toLowerCase();
  const businessContext = `${industryRaw} ${profile?.description || ''} ${assessment?.answers?.guided?.product || ''}`
    .trim()
    .toLowerCase();

  if (!industry && businessContext.length < 10) {
    return {
      sector: 'Needs classification',
      evidence: 'Business activity and product description are missing or too brief to assign a SETUP sector.',
      needsRegionalValidation: false
    };
  }

  if (/(beverage|drink|inumin|juice|katas|coffee roast|kape|tsaa|tea|wine|alak|brew|bottled water|tubig)/i.test(businessContext)) {
    return {
      sector: 'Beverage manufacturing',
      evidence: `Business activity indicates beverage production (${industryRaw || 'product description'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(food|pagkain|mango|mangga|chips|bakery|panaderia|tinapay|snack|merienda|cacao|tsokolate|meat|karne|kakanin|dried|pinatuyo|tuyo|pastry|noodle|pansit|spice|pampalasa|condiment|preserve|atsara|bagoong)/i.test(businessContext)) {
    return {
      sector: 'Food processing',
      evidence: `Business activity aligns with Food processing (${industryRaw || assessment?.answers?.guided?.product || 'product profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(fish|isda|daing|tinapa|aquaculture|seaweed|seafood|bangus|tilapia|marine|crab|alimango|shrimp|hipon)/i.test(businessContext)) {
    return {
      sector: 'Fisheries and aquaculture',
      evidence: `Business activity aligns with Fisheries and aquaculture (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(agri|sakahan|bukid|farm|crop|tanim|livestock|hayop|poultry|manok|baboy|rice|bigas|palay|corn|mais|coconut|niyog|kopra|vegetable|gulay|dairy|gatas|hog|cattle)/i.test(businessContext)) {
    return {
      sector: 'Crop and livestock production',
      evidence: `Business activity aligns with Crop and livestock production (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(furniture|muwebles|wood|kahoy|modular kitchen|kusina|cabinet|kabinet|carpentry|karpinterya|rattan|yantok|bamboo|kawayan|lumber|tabla|edge band)/i.test(businessContext)) {
    return {
      sector: 'Wood products and furniture',
      evidence: `Business activity aligns with Wood products and furniture (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(metal|bakal|machin|makina|welding|hinang|fabricat|cnc|steel|iron|engineering|machine shop|tooling)/i.test(businessContext)) {
    return {
      sector: 'Fabricated metals and machinery',
      evidence: `Business activity aligns with Fabricated metals and machinery (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(gift|regalo|craft|handicraft|decor|signage|karatula|decal|sticker|print|imprenta|weaving|habi|pottery|palayok|marble|marmol|souvenir|apparel|garment|tahi|pananahi|textile|tela)/i.test(businessContext)) {
    return {
      sector: 'Gifts and crafts',
      evidence: `Business activity aligns with Gifts, crafts & creative production (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(health|kalusugan|pharma|gamot|herbal|halamang gamot|cosmetic|wellness|soap|sabon|essential oil|langis|diagnostic)/i.test(businessContext)) {
    return {
      sector: 'Health and pharmaceuticals',
      evidence: `Business activity aligns with Health and pharmaceuticals (${industryRaw || 'profile'}).`,
      needsRegionalValidation: false
    };
  }
  if (/(software|electronics|semiconductor|ict\b|hardware manufactur|it services)/i.test(industry)) {
    return {
      sector: 'ICT and electronics',
      evidence: `Declared business industry is ICT and electronics (${industryRaw}).`,
      needsRegionalValidation: false
    };
  }

  // Keep actual retail / trading / general service activities out of ICT sector even if they ask for POS
  if (/(retail|tindahan|store|wholesale|trading|service|serbisyo|hospitality|salon|laundry|labahan|hardware store|grocery|sari-sari)/i.test(businessContext)) {
    return {
      sector: 'Other regional priority',
      evidence: `Actual business activity is ${industryRaw || 'retail/services'} (kept separate from digital tools; confirm regional SETUP priority eligibility with PSTO).`,
      needsRegionalValidation: true
    };
  }

  if (industryRaw) {
    return {
      sector: 'Other regional priority',
      evidence: `Declared industry "${industryRaw}" requires PSTO verification against the current DOST-MIMAROPA SETUP priority list.`,
      needsRegionalValidation: true
    };
  }

  return {
    sector: 'Needs classification',
    evidence: 'Insufficient business activity details to confirm a SETUP priority sector.',
    needsRegionalValidation: false
  };
}

/**
 * Classifies an MSME's concern while separating actual business sector from
 * technical domain, observed gap, candidate DOST programs, and referral tier.
 * Falls back to `Needs classification` when submitted facts are too thin.
 */
export function classifyMsmeConcern(input: {
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
}): TechnicalClassification {
  const { profile, assessment } = input;
  const g = assessment?.answers?.guided;
  const text = collectText(profile, assessment);

  const signalLength = [
    profile?.industry,
    profile?.description,
    assessment?.industry,
    g?.product,
    g?.process,
    g?.bottleneck,
    g?.equipment
  ]
    .filter(Boolean)
    .join(' ')
    .trim().length;

  const hasStructuredAnswers = Boolean(
    (assessment?.answers?.productionChallenges?.length ?? 0) > 0 ||
      (assessment?.answers?.goals?.length ?? 0) > 0 ||
      assessment?.answers?.inventoryManagement
  );

  if (signalLength < 12 && !hasStructuredAnswers) {
    return {
      status: 'needs-classification',
      businessSector: 'Needs classification',
      primaryDomain: 'Needs classification',
      secondaryDomains: [],
      observedGap: 'Insufficient operational details — capture product, workflow, and primary bottleneck first.',
      interventionType: 'Specialist assessment',
      candidatePrograms: [
        {
          program: 'PSTO Initial Consultation / TNA Form 01',
          reason: 'Collect baseline product, process, and site facts before recommending equipment or funding.',
          source: 'DOST PSTO Citizen’s Charter & TNA Guide'
        }
      ],
      referralTier: 'PSTO',
      referralReason: 'Start with the local Provincial Science and Technology Office for initial profiling.',
      evidence: ['Submitted profile and assessment fields do not yet describe the core product or bottleneck.'],
      explanation:
        'Marked as Needs classification because available facts are too thin to assign a reliable sector or technical domain.'
    };
  }

  const sectorResult = inferBusinessSector(profile, assessment);
  const evidence: string[] = [sectorResult.evidence];

  // Score technical domains independently from business sector (English + Tagalog/Taglish keywords + explicit assistanceTypes)
  const assist = g?.assistanceTypes ?? [];
  const wantsEquipment = assist.length === 0 || assist.includes('equipment');
  const allows = (need: AssistanceNeedType, inferred: boolean) => assist.length ? assist.includes(need) : inferred;
  const rawDomainScores: { domain: TechnicalDomainLabel; score: number; reason: string }[] = [
    {
      domain: 'Processing and preservation',
      score:
        (/(dry|dryer|dehydrat|pinatuyo|pagpapatuyo|pagkatuyo|bilad|biladan|tuyo|cook|luto|roast|mill|giling|pulveriz|pasteur|chill|cold|palamig|ferment|spoil|panis|sira|humid|halumigmig|rain|ulan|maulan|batch)/i.test(text)
          ? 3
          : 0) +
        (/(food|pagkain|mango|mangga|chips|fish|isda|meat|karne|fruit|prutas|agri|gulay)/i.test(text) ? 1 : 0) +
        (assist.includes('equipment') ? 2 : 0),
      reason: 'Workflow mentions drying, processing, spoilage, or batch preservation.'
    },
    {
      domain: 'Packaging and labeling',
      score:
        (/(vacuum|pouch|supot|seal|selyo|packag|balot|babalot|pagbabalot|label|tatak|shelf life|fda|nutrition facts|bottle|bote|foil)/i.test(text)
          ? 3
          : 0) + (assist.includes('packaging') ? 5 : 0),
      reason: 'Workflow mentions sealing, moisture-barrier pouches, shelf life, or product labeling.'
    },
    {
      domain: 'Woodworking',
      score: /(edge band|banding|panel saw|modular kitchen|kusina|cabinet|kabinet|furniture|muwebles|wood|kahoy|board|tabla|pvc strip|carpentry|karpinterya)/i.test(text)
        ? 4
        : 0,
      reason: 'Workflow involves woodworking, modular cabinetry, or PVC edge banding.'
    },
    {
      domain: 'Metals and fabrication',
      score: /(co2|fiber laser|laser|cnc|signage|karatula|decal|sticker|acrylic|weld|hinang|metal|bakal|engrav|ukit|sheet cut|putol|fabricat)/i.test(text)
        ? 4
        : 0,
      reason: 'Workflow involves laser cutting/marking, signage fabrication, or metalworking.'
    },
    {
      domain: 'Digital operations',
      score:
        (/(pos\b|point of sale|cashier|kaha|receipt|resibo|inventory|imbentaryo|bookkeep|accounting|talaan|erp|e-commerce|onestore|online order|benta online|checkout)/i.test(
          text
        )
          ? 3
          : 0) +
        (assessment?.answers?.inventoryManagement === 'manual' ||
        assessment?.answers?.accountingMethod === 'manual'
          ? 1
          : 0) +
        (assist.includes('digital-tools') ? 5 : 0),
      reason: 'Operations highlight manual inventory, sales checkout/POS, oneStore.ph e-commerce, or digital record-keeping gaps.'
    },
    {
      domain: 'Lab testing and quality',
      score:
        (/(lab|rstl|onelab|ph level|moisture|halumigmig|microb|shelf-life|shelf life|test|pagsusuri|calibrat|mold|amag|fda|cgmp|haccp|food safety)/i.test(text)
          ? 3
          : 0) +
        (assist.includes('lab-testing') ? 6 : 0) +
        (assist.includes('training-food-safety') ? 4 : 0),
      reason: 'Case requires laboratory moisture, pH, microbiological, shelf-life, or food-safety quality verification.'
    },
    {
      domain: 'Utilities and resource efficiency',
      score:
        (/(unreliable power|brownout|kuryente|boltahe|voltage|3-phase|three-phase|outage|solar|waste disposal|basura|effluent|water supply|tubig)/i.test(text)
          ? 3
          : 0) + (g?.wasteDisposalReady === 'needs-plan' ? 1 : 0),
      reason: 'Site conditions flag electrical load, waste disposal, or utility reliability constraints.'
    }
  ];
  if (allows('patent-ip', false)) {
    rawDomainScores.push({ domain: 'Intellectual property', score: 6, reason: 'The applicant selected Patent/IP assistance.' });
  }
  const serviceDomains: Partial<Record<AssistanceNeedType, TechnicalDomainLabel>> = {
    'patent-ip': 'Intellectual property', 'lab-testing': 'Lab testing and quality', packaging: 'Packaging and labeling',
    'training-food-safety': 'Lab testing and quality', 'digital-tools': 'Digital operations'
  };
  const scopedDomains = new Set(assist.map((need) => serviceDomains[need]));
  const domainScores = rawDomainScores.filter((d) => d.score > 0 && (wantsEquipment || scopedDomains.has(d.domain)))
    .sort((a, b) => b.score - a.score);

  const primaryDomain: TechnicalDomainLabel = domainScores[0]?.domain ?? 'Needs classification';
  const secondaryDomains = domainScores.slice(1, 3).map((d) => d.domain);
  if (domainScores[0]) evidence.push(domainScores[0].reason);
  if (domainScores[1]) evidence.push(`Secondary domain: ${domainScores[1].domain} — ${domainScores[1].reason}`);

  // Observed gap stored separately from sector and domain
  const reportedServiceNeed = !wantsEquipment ? g?.followUps?.find((item) => item.id.startsWith('assist-'))?.answer.trim() : undefined;
  const observedGap = reportedServiceNeed || (g?.bottleneck?.trim()
    ? g.bottleneck.trim()
    : primaryDomain === 'Processing and preservation'
      ? 'Inconsistent processing throughput or moisture control.'
      : primaryDomain === 'Packaging and labeling'
        ? 'Manual sealing or packaging limiting shelf life and retail readiness.'
        : primaryDomain === 'Woodworking'
          ? 'Manual woodworking/edge-banding throughput bottleneck.'
          : primaryDomain === 'Metals and fabrication'
            ? 'Precision cutting, marking, or signage fabrication bottleneck.'
            : primaryDomain === 'Digital operations'
              ? 'Manual sales, checkout, or inventory tracking.'
              : primaryDomain === 'Lab testing and quality'
                ? 'Missing certified laboratory quality or shelf-life validation.'
                : 'Operational bottleneck needs on-site PSTO verification.');

  // Determine intervention type (respect explicit non-equipment DOST selections)
  let interventionType: InterventionType = 'Equipment or process upgrade';
  if (!wantsEquipment && assist.includes('patent-ip')) {
    interventionType = 'Specialist assessment';
  } else if (!wantsEquipment && assist.includes('lab-testing')) {
    interventionType = 'Laboratory testing';
  } else if (!wantsEquipment && assist.includes('packaging')) {
    interventionType = 'Packaging support';
  } else if (!wantsEquipment && (assist.includes('training-food-safety') || assist.includes('consultancy'))) {
    interventionType = 'Skills or productivity support';
  } else if (primaryDomain === 'Lab testing and quality' && !/(dryer|sealer|laser|edge band|pos|machine|equipment)/i.test(text)) {
    interventionType = 'Laboratory testing';
  } else if (primaryDomain === 'Packaging and labeling' && !/(dryer|laser|edge band|cooker)/i.test(text)) {
    interventionType = 'Packaging support';
  } else if (/(training|cgmp|haccp|food safety|layout|productivity|lean|workflow audit|consult)/i.test(text) && !/(dryer|laser|edge band|sealer)/i.test(text)) {
    interventionType = 'Skills or productivity support';
  } else if (primaryDomain === 'Needs classification') {
    interventionType = 'Specialist assessment';
  }

  // Candidate DOST programs/services (including non-equipment pathways, oneStore.ph & referrals)
  const candidatePrograms: CandidateProgramRoute[] = [];
  const years = Number(profile?.yearsOperating ?? 0);
  const setupLikely =
    !sectorResult.needsRegionalValidation &&
    sectorResult.sector !== 'Needs classification' &&
    profile?.filipinoOwned !== false &&
    (years === 0 || years >= 3);

  if (wantsEquipment) {
    if (setupLikely) {
      candidatePrograms.push({
        program: 'DOST SETUP 4.0 / TNA',
        reason: 'Aligned with priority sector equipment or process upgrading (0% interest refundable iFund after TNA & RTEC; 1,200+ MIMAROPA MSMEs supported).',
        source: 'DOST-MIMAROPA SETUP 4.0 Guidelines'
      });
    } else {
      candidatePrograms.push({
        program: 'PSTO Eligibility Verification & TNA',
        reason:
          years > 0 && years < 3
            ? `Enterprise has ${years} year(s) operating (below the 3-year SETUP guideline); confirm non-iFund DOST support first.`
            : 'Confirm regional SETUP priority-sector eligibility and registration requirements with PSTO.',
        source: 'DOST SETUP 4.0 Eligibility Criteria'
      });
    }
  }

  if (allows('patent-ip', /(patent|utility model|trademark|copyright|intellectual property|\bip\b)/i.test(text))) {
    candidatePrograms.push({
      program: 'DOST-TAPI IP Assistance (Patent, Utility Model & Trademark Referral)',
      reason: 'Patent, utility model, industrial design, and trademark filings are assisted through DOST-TAPI & IPOPHL outside SETUP equipment loans.',
      source: 'DOST-TAPI & DOST-MIMAROPA Technical Services Referral Guide'
    });
  }

  if (allows('lab-testing', /(lab|rstl|onelab|moisture|ph|mold|shelf life|microb|food|beverage)/i.test(text))) {
    candidatePrograms.push({
      program: 'DOST-MIMAROPA RSTL / OneLab',
      reason: 'Provides moisture, pH, microbiological, nutrition, and shelf-life lab testing (separate from equipment quotations).',
      source: 'DOST-MIMAROPA RSTL & OneLab'
    });
  }

  if (allows('packaging', primaryDomain === 'Packaging and labeling' || secondaryDomains.includes('Packaging and labeling'))) {
    candidatePrograms.push({
      program: 'DOST Packaging & Labeling Assistance (ITDI / MIMAROPA)',
      reason: 'Supports moisture-barrier pouch specification and FDA-compliant retail label design.',
      source: 'DOST-ITDI Packaging Technology Division'
    });
  }

  if (allows('training-food-safety', /(food safety|cgmp|haccp|sanitation|training|pagsasanay)/i.test(text))) {
    candidatePrograms.push({
      program: 'DOST Food Safety (cGMP / HACCP) & Technical Skills Training',
      reason: 'Equips owners and staff with Good Manufacturing Practices, food-safety compliance, and operational skills via PSTO & regional specialists.',
      source: 'DOST-MIMAROPA S&T Human Resource & Food Safety Services'
    });
  }

  if (allows('consultancy', true) && (
    sectorResult.sector === 'Crop and livestock production' ||
    sectorResult.sector === 'Fisheries and aquaculture'
  )) {
    candidatePrograms.push({
      program: 'CAPE (Consultancy for Agricultural Productivity Enhancement)',
      reason: 'Non-equipment farm/aquaculture productivity consultancy available ahead of or alongside SETUP.',
      source: 'DOST-MIMAROPA Agri-Aqua Support'
    });
  } else if (allows('consultancy', /(slow|layout|bottleneck|waste|throughput|defect|productivity|consult|konsultasyon)/i.test(text))) {
    candidatePrograms.push({
      program: 'MPEX (Manufacturing Productivity Extension)',
      reason: 'Industrial engineering plant-layout and process bottleneck consultancy.',
      source: 'DOST-MIMAROPA Consultancy Services'
    });
  }

  if (allows('digital-tools',
    primaryDomain === 'Digital operations' ||
    assessment?.answers?.goals?.includes('online') ||
    /(onestore|e-commerce|online|digital|inventory|pos\b)/i.test(text)
  )) {
    candidatePrograms.push({
      program: 'DOST oneStore.ph & MIMAROPA SUC Digitalization Initiatives',
      reason: 'Connects MSME products to wider markets via oneStore.ph online hubs/kiosks and builds inventory/production digitalization with MIMAROPA SUCs.',
      source: 'DOST oneStore.ph & DOST-MIMAROPA Innovation & Digitalization Program'
    });
  }

  if (!assist.length && /(research grant|r&d|thesis|clinical trial|academic research)/i.test(text)) {
    candidatePrograms.push({
      program: 'DOST Regional R&D Councils (Referral Only)',
      reason: 'Academic and R&D proposals are redirected to DOST R&D councils rather than SETUP.',
      source: 'DOST-MIMAROPA Technical Services Referral Guide'
    });
  }

  if (!candidatePrograms.length) {
    candidatePrograms.push({
      program: 'PSTO Technical Consultation & Referral',
      reason: 'Start with your Provincial Science and Technology Office to route your specific non-equipment request.',
      source: 'DOST-MIMAROPA PSTO Services'
    });
  }

  // Referral tier (kept strictly separate from SETUP RD vs NPMO approval/signature tier)
  let referralTier: ReferralTier = 'PSTO';
  let referralReason = 'Start with the applicant’s local PSTO for intake verification and on-site consultation.';

  if (
    assist.includes('patent-ip') ||
    assist.includes('packaging') ||
    /(patent|utility model|trademark|intellectual property|\bip\b)/i.test(text) ||
    /(itdi|fda-compliant label)/i.test(text)
  ) {
    referralTier = 'National';
    referralReason = 'Requires specialized national institute or DOST-TAPI / ITDI support beyond provincial capability.';
  } else if (
    assist.includes('lab-testing') ||
    assist.includes('training-food-safety') ||
    primaryDomain === 'Lab testing and quality' ||
    secondaryDomains.includes('Lab testing and quality') ||
    secondaryDomains.length >= 2 ||
    g?.wasteDisposalReady === 'needs-plan'
  ) {
    referralTier = 'Regional';
    referralReason =
      'Multi-domain review or RSTL/OneLab testing requires DOST-MIMAROPA Regional specialists alongside PSTO.';
  } else if (
    primaryDomain === 'Metals and fabrication' ||
    primaryDomain === 'Woodworking' ||
    /(humid|flood|unreliable power|3-phase)/i.test(text)
  ) {
    referralTier = 'Cross-Province';
    referralReason =
      'Technical equipment/power verification benefits from cross-province DOST MIMAROPA or SUC engineering specialists.';
  }

  if (g?.availablePower) evidence.push(`Declared site power: ${g.availablePower}.`);
  if (g?.environmentalConditions?.length) {
    evidence.push(`Site conditions: ${g.environmentalConditions.join(', ')}.`);
  }

  const status: TechnicalClassification['status'] =
    sectorResult.sector === 'Needs classification' && primaryDomain === 'Needs classification'
      ? 'needs-classification'
      : 'classified';

  const explanation =
    status === 'needs-classification'
      ? 'Facts are currently insufficient to confirm sector and technical domain; schedule PSTO intake first.'
      : `Business activity is classified under ${sectorResult.sector}, while the primary technical domain is ${primaryDomain} addressing "${observedGap}". Recommended referral starts at ${referralTier} level.`;

  return {
    status,
    businessSector: sectorResult.sector,
    primaryDomain,
    secondaryDomains,
    observedGap,
    interventionType,
    candidatePrograms,
    referralTier,
    referralReason,
    evidence,
    explanation
  };
}

function buildLeadUnknowns(lead: SourcingLead): string[] {
  const unknowns: string[] = [];
  if (lead.pricePhp.min === null && lead.pricePhp.max === null) {
    unknowns.push(
      lead.kind === 'service'
        ? 'Current laboratory test fee schedule must be confirmed with RSTL/OneLab.'
        : 'Current price requires a written supplier quotation.'
    );
  }
  if (
    lead.kind === 'equipment' &&
    (!lead.documentedProvincialCoverage || /(unconfirmed|unpublished|confirm)/i.test(lead.delivery))
  ) {
    unknowns.push('MIMAROPA / island freight, delivery schedule, and commissioning must be confirmed in writing.');
  }
  if (
    lead.kind === 'equipment' &&
    (!lead.publishedWarranty || /(unpublished|unconfirmed|verify)/i.test(lead.warrantyAndSupport))
  ) {
    unknowns.push('Written warranty duration, spare parts turnaround, and on-island field service need confirmation.');
  }
  if (/(confirm|check)/i.test(lead.specs)) {
    unknowns.push('Match rated capacity, electrical load, and work area against on-site TNA measurements.');
  }
  return unknowns;
}

export function formatLeadPrice(price: SourcingLead['pricePhp']): string {
  if (price.min === null && price.max === null) {
    return price.basis === 'current_fee_to_confirm'
      ? 'Confirm current RSTL fee schedule'
      : 'Quote required (confirm in writing)';
  }
  if (price.min !== null && price.max !== null && price.min === price.max) {
    const label =
      price.basis === 'published_hardware_package'
        ? 'published hardware package'
        : price.basis === 'published_sale_price'
          ? 'published sale price'
          : 'published price';
    return `₱${price.min.toLocaleString('en-PH')} (${label})`;
  }
  const low = price.min ?? price.max ?? 0;
  const high = price.max ?? price.min ?? low;
  return `₱${low.toLocaleString('en-PH')} – ₱${high.toLocaleString('en-PH')} (indicative)`;
}

function buildLeadPlainHelp(
  lead: SourcingLead,
  productLabel: string,
  bottleneckLabel: string
): string {
  const prod = productLabel || 'your main product';
  const cat = `${lead.category} ${lead.model}`.toLowerCase();

  if (/(dry|dehydrat|fdt-10|bne-dry)/i.test(cat)) {
    return `For ${prod}: replaces unpredictable open sun drying with steady enclosed heat so every batch dries evenly even during rainy or humid weeks — cutting spoilage and helping you deliver orders on schedule.`;
  }
  if (/(vacuum|sealer|j-v006)/i.test(cat)) {
    return `For ${prod}: pulls air out of every pouch before sealing so moisture and mold stay out, keeping your product crisp longer for retail stores, pasalubong centers, and distant buyers.`;
  }
  if (/(edge band|ebm180|wood|furniture)/i.test(cat)) {
    return `For ${prod}: glues and trims clean PVC cabinet edges in minutes instead of slow manual contact-cement work, giving cleaner factory-grade corners and letting your shop finish more orders per week.`;
  }
  if (/(co2|signage|cmh1309)/i.test(cat)) {
    return `For ${prod}: cuts and engraves acrylic, wood, and signage sheets cleanly and automatically instead of slow hand-cutting, reducing wasted sheets and opening higher-margin custom orders.`;
  }
  if (/(fiber laser|marker)/i.test(cat)) {
    return `For ${prod}: permanently etches logos, labels, and custom markings onto metal or hard parts in seconds — great for custom branding (note: marks surfaces rather than cutting thick sheets).`;
  }
  if (/(pos|point of sale|kwikpos)/i.test(cat)) {
    return `For ${prod}: automatically records every sale, receipt, and remaining stock item at the counter so you stop spending nights counting paper notebooks or running out of best-sellers.`;
  }
  if (lead.kind === 'material' || /(pouch|packag)/i.test(cat)) {
    return `For ${prod}: protects your finished packs against humidity and gives clean, retail-ready packaging that meets supermarket and FDA labeling expectations.`;
  }
  if (lead.kind === 'service' || /(rstl|onelab|lab)/i.test(cat)) {
    return `For ${prod}: provides official DOST lab test results (moisture, safety, and shelf life) so retail buyers, hotels, and FDA reviewers trust your product quality.`;
  }
  if (bottleneckLabel) {
    return `For ${prod}: directly targets your bottleneck ("${bottleneckLabel}") by upgrading your ${lead.category.toLowerCase()} step for faster, more consistent daily output.`;
  }
  return `For ${prod}: upgrades your ${lead.category.toLowerCase()} step to improve daily output consistency, reduce manual rework, and help you fulfill bigger buyer orders.`;
}

/**
 * Ranks public sourcing leads by technical fit and documented provincial
 * delivery/service coverage ahead of raw base proximity, returning up to 5
 * distinct equipment suppliers plus separate service/lab referrals (e.g., RSTL).
 */
export function scopeMarketLeads(input: {
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
  classification?: TechnicalClassification;
  leads?: readonly SourcingLead[];
  filters?: MarketScopeFilters;
  supplierRatings?: Record<string, VerifiedSupplierRating>;
}): {
  equipmentShortlist: ScopedSupplierMatch[];
  materialsShortlist: ScopedSupplierMatch[];
  serviceReferrals: ScopedSupplierMatch[];
  totalEvaluated: number;
} {
  const { profile, assessment, leads: catalog = VERIFIED_SOURCING_LEADS, filters = {}, supplierRatings = {} } = input;
  const selected = assessment?.answers?.guided?.assistanceTypes;
  const leads = !selected?.length ? catalog : catalog.filter((lead) => {
    if (lead.kind === 'equipment') return selected.includes('equipment');
    if (lead.kind === 'material') return selected.includes('packaging');
    return selected.includes('lab-testing') && lead.id === 'dost-mimaropa-rstl';
  });
  const classification = input.classification ?? classifyMsmeConcern({ profile, assessment });
  const text = collectText(profile, assessment);
  const guidedProduct = (assessment?.answers?.guided?.product ?? '').trim();
  const guidedBottleneck = (assessment?.answers?.guided?.bottleneck ?? '').trim();
  const queryRaw = (filters.query ?? '').trim().toLowerCase();
  const queryTokens = queryRaw
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const address = (profile?.address ?? '').toLowerCase();
  const isMimaropa = /(romblon|mindoro|marinduque|palawan|odiongan|calapan|roxas|mamburao|boac|puerto princesa|mimaropa)/i.test(
    address
  );

  const scoreLead = (lead: SourcingLead): ScopedSupplierMatch => {
    const fitReasons: string[] = [];
    let technicalFitScore = 16;

    if (lead.domains[0] === classification.primaryDomain) {
      technicalFitScore += 34;
      fitReasons.push(`Matches primary technical domain (${classification.primaryDomain}).`);
    } else if (lead.domains.includes(classification.primaryDomain)) {
      technicalFitScore += 24;
      fitReasons.push(`Complements primary technical domain (${classification.primaryDomain}).`);
    } else if (lead.domains.some((d) => classification.secondaryDomains.includes(d))) {
      technicalFitScore += 20;
      fitReasons.push(`Supports secondary domain (${lead.domains.join(', ')}).`);
    }

    const matchedKeywords = lead.keywords.filter((kw) => text.includes(kw));
    if (matchedKeywords.length) {
      technicalFitScore += Math.min(22, matchedKeywords.length * 6);
      fitReasons.push(`Matches assessment terms: ${matchedKeywords.slice(0, 3).join(', ')}.`);
    }

    if (queryTokens.length) {
      const leadHaystack = `${lead.supplier} ${lead.model} ${lead.category} ${lead.specs} ${lead.keywords.join(' ')}`.toLowerCase();
      const hits = queryTokens.filter((tok) => leadHaystack.includes(tok));
      if (hits.length) {
        technicalFitScore = Math.max(technicalFitScore, 34) + Math.min(36, hits.length * 14);
        fitReasons.unshift(`Matches device search: ${hits.slice(0, 4).join(', ')}.`);
      } else {
        technicalFitScore = Math.max(8, technicalFitScore - 18);
      }
    }
    technicalFitScore = Math.min(70, technicalFitScore);

    // Documented provincial delivery/service coverage ranked ahead of raw base proximity
    let coverageScore = 6;
    if (lead.documentedProvincialCoverage) {
      coverageScore += 14;
      fitReasons.push('Documented provincial cargo, nationwide shipping, or regional lab handoff.');
    }
    if (lead.publishedWarranty) {
      coverageScore += 7;
      fitReasons.push('Advertises local warranty or after-sales technical support.');
    }
    if (isMimaropa && /(palawan|mindoro|romblon|marinduque|mimaropa)/i.test(lead.base)) {
      coverageScore += 3;
      fitReasons.push(`Regional MIMAROPA base (${lead.base}).`);
    }
    coverageScore = Math.min(30, coverageScore);

    if (!fitReasons.length) {
      fitReasons.push(`Available ${lead.category.toLowerCase()} lead for DOST comparison.`);
    }

    return {
      ...lead,
      verifiedRating: supplierRatings[lead.id] ?? lead.verifiedRating ?? null,
      matchScore: technicalFitScore + coverageScore,
      technicalFitScore,
      coverageScore,
      fitReasons,
      unknowns: buildLeadUnknowns(lead),
      plainLanguageHelp: buildLeadPlainHelp(lead, guidedProduct, guidedBottleneck)
    };
  };

  const equipmentCandidates = leads
    .filter((l) => l.kind === 'equipment')
    .filter((l) => {
      if (filters.domain && filters.domain !== 'all' && !l.domains.includes(filters.domain)) {
        return false;
      }
      if (filters.pricingFilter === 'published-only' && l.pricePhp.min === null) {
        return false;
      }
      if (filters.coverageFilter === 'documented-delivery' && !l.documentedProvincialCoverage) {
        return false;
      }
      if (filters.coverageFilter === 'published-warranty' && !l.publishedWarranty) {
        return false;
      }
      if (
        typeof filters.maxBudget === 'number' &&
        Number.isFinite(filters.maxBudget) &&
        filters.maxBudget > 0 &&
        l.pricePhp.min !== null &&
        l.pricePhp.min > filters.maxBudget
      ) {
        return false;
      }
      return true;
    })
    .map(scoreLead)
    .sort((a, b) => {
      if (queryTokens.length) {
        const aHit = a.fitReasons.some((r) => r.startsWith('Matches device search:')) ? 1 : 0;
        const bHit = b.fitReasons.some((r) => r.startsWith('Matches device search:')) ? 1 : 0;
        if (bHit !== aHit) return bHit - aHit;
      }
      return b.matchScore - a.matchScore || b.technicalFitScore - a.technicalFitScore;
    });

  // Up to 5 distinct equipment suppliers
  const seenSuppliers = new Set<string>();
  const equipmentShortlist: ScopedSupplierMatch[] = [];
  for (const item of equipmentCandidates) {
    const key = item.supplier.trim().toLowerCase();
    if (seenSuppliers.has(key)) continue;
    seenSuppliers.add(key);
    equipmentShortlist.push(item);
    if (equipmentShortlist.length >= 5) break;
  }

  const materialsShortlist = leads
    .filter((l) => l.kind === 'material')
    .filter((l) => !filters.domain || filters.domain === 'all' || l.domains.includes(filters.domain))
    .map(scoreLead)
    .sort((a, b) => b.matchScore - a.matchScore);

  const serviceReferrals = leads
    .filter((l) => l.kind === 'service')
    .map(scoreLead)
    .sort((a, b) => b.matchScore - a.matchScore);

  return {
    equipmentShortlist,
    materialsShortlist,
    serviceReferrals,
    totalEvaluated: leads.length
  };
}

/**
 * Historical DOST-MIMAROPA beneficiary reference cases grounded in field
 * interviews (Michael Morante / Stick It Decal, Architect Wilfredo Apacible /
 * Pammy Paolo Modular Kitchen) and verified regional food/agri patterns.
 */
export const HISTORICAL_DOST_CASES: readonly HistoricalDostCase[] = [
  {
    id: 'hist-mimaropa-dried-fruit',
    title: 'Provincial Dried Fruit & Root-Crop Processor (Cabinet Dryer + Sealer)',
    province: 'Romblon / Oriental Mindoro',
    businessSector: 'Food processing',
    primaryDomain: 'Processing and preservation',
    setupPhase: 'SETUP Phase 1',
    intervention: 'Mechanical Cabinet Dryer + Commercial Vacuum Sealer + RSTL moisture/microbial validation',
    observedOutcome:
      'Eliminated rainy-season open sun-drying spoilage, standardized batch moisture below 15%, and unlocked retail pasalubong & supermarket accounts.',
    keyLesson:
      'Verify 220V circuit capacity and wet-load tray yield during on-site TNA before locking supplier quotations.',
    programTrack: 'SETUP 4.0 iFund + RSTL / OneLab',
    sourceNote: 'DOST-MIMAROPA Food Processing Reference Case'
  },
  {
    id: 'hist-stick-it-decal',
    title: 'Stick It Decal & Advertising Services (Phase 1 & Phase 2 Signage Upgrade)',
    province: 'Roxas, Oriental Mindoro',
    businessSector: 'Gifts and crafts',
    primaryDomain: 'Metals and fabrication',
    setupPhase: 'SETUP Phase 1 (₱1.5M) → Phase 2',
    intervention: 'Large-Format Printer & CO₂ Laser Cutter (Phase 1) followed by Fiber Laser upgrade (Phase 2)',
    observedOutcome:
      'Grew from a solo home-based decal hobby with barangay clearance into a commercial signage enterprise on 36-month 0% interest PDCs, earning renewal for Phase 2.',
    keyLesson:
      'Completing the 5-aspect Project Proposal (Profit, Employment & Community Impact) prevented buying an under-spec machine.',
    programTrack: 'SETUP 4.0 iFund (Multi-Phase)',
    sourceNote: 'Field Interview — Michael Morante, DOST-MIMAROPA SETUP Phase-2 Beneficiary'
  },
  {
    id: 'hist-pammy-paolo-kitchen',
    title: 'Pammy Paolo Modular Kitchen (Industrial Edge Banding Upgrade)',
    province: 'Bulusan, Oriental Mindoro',
    businessSector: 'Wood products and furniture',
    primaryDomain: 'Woodworking',
    setupPhase: 'SETUP Phase 1 → Phase 2 Renewal',
    intervention: 'Larger, faster industrial PVC Edge Banding Machine replacing manual/small unit',
    observedOutcome:
      'Accelerated board edge-banding production speed and finish consistency, leading to an active Phase 2 expansion request.',
    keyLesson:
      'Confirm supplier after-sales warranty and repair coverage before purchase (DOST does not repair machines); permanent DTI/BIR documents carry over on Phase 2.',
    programTrack: 'SETUP 4.0 iFund (Multi-Phase)',
    sourceNote: 'Field Interview — Arch. Wilfredo Apacible, DOST-MIMAROPA SETUP Beneficiary'
  },
  {
    id: 'hist-mimaropa-packaging-lab',
    title: 'Food Packaging & FDA Shelf-Life Compliance Upgrade',
    province: 'MIMAROPA Regional',
    businessSector: 'Food processing',
    primaryDomain: 'Packaging and labeling',
    setupPhase: 'RSTL + ITDI Packaging Support',
    intervention: 'Moisture-barrier laminated pouches, FDA-compliant nutrition labels, and RSTL/OneLab shelf-life testing',
    observedOutcome:
      'Extended retail shelf life under humid island storage and met grocery labeling standards prior to scaling production.',
    keyLesson:
      'Pair RSTL laboratory testing early with vacuum sealing so shelf-life claims are backed by certified lab data.',
    programTrack: 'DOST-ITDI Packaging & RSTL / OneLab',
    sourceNote: 'DOST-MIMAROPA Packaging & RSTL Reference'
  },
  {
    id: 'hist-mimaropa-retail-pos',
    title: 'MSME Digital Sales & Inventory Modernization',
    province: 'Oriental Mindoro / Romblon',
    businessSector: 'Other regional priority',
    primaryDomain: 'Digital operations',
    setupPhase: 'DOST Digitalization / MPEX Support',
    intervention: 'Single-screen POS hardware + inventory & daily sales bookkeeping workflow',
    observedOutcome:
      'Replaced manual notebook tracking with daily sales/stock audit trails, improving financial statement readiness for future equipment assistance.',
    keyLesson:
      'Compare total software licensing + hardware cost separately and confirm municipal delivery/setup support before purchase.',
    programTrack: 'DOST Digital Operations & MPEX',
    sourceNote: 'DOST-MIMAROPA MSME Digitalization Reference'
  }
];

export function matchHistoricalCases(input: {
  classification: TechnicalClassification;
}): HistoricalDostCase[] {
  const { classification } = input;
  return [...HISTORICAL_DOST_CASES]
    .map((c) => {
      let score = 0;
      if (c.primaryDomain === classification.primaryDomain) score += 50;
      if (classification.secondaryDomains.includes(c.primaryDomain)) score += 25;
      if (c.businessSector === classification.businessSector) score += 35;
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.c);
}

/**
 * Computes an indicative business impact & payback estimate based strictly on
 * declared or user-adjusted inputs — never fabricating guaranteed ROI.
 */
export function estimateBusinessImpact(input: {
  requestedAmount: number;
  monthlyBenefitPhp?: number | null;
  refundMonths?: 36 | 60;
  counterpartReady?: string;
  primaryDomain?: TechnicalDomainLabel;
}): BusinessImpactEstimate {
  const requestedAmount = Math.max(5_000, Math.min(5_000_000, Math.round(input.requestedAmount || 85_000)));
  const refundMonths: 36 | 60 = input.refundMonths === 60 ? 60 : 36;
  const graceMonths = 12;
  const monthlyRefund = Math.round(requestedAmount / refundMonths);

  // Conservative default assumption if user hasn't typed their own monthly gain/savings yet
  const monthlyBenefitAssumption =
    typeof input.monthlyBenefitPhp === 'number' && Number.isFinite(input.monthlyBenefitPhp) && input.monthlyBenefitPhp > 0
      ? Math.round(input.monthlyBenefitPhp)
      : Math.max(3_500, Math.round(monthlyRefund * 1.45));

  const indicativePaybackMonths =
    monthlyBenefitAssumption > 0 ? Math.max(1, Math.ceil(requestedAmount / monthlyBenefitAssumption)) : null;
  const threeYearNetCashflow = monthlyBenefitAssumption * 36 - requestedAmount;

  let repaymentRisk: BusinessImpactEstimate['repaymentRisk'] = 'low';
  if (input.counterpartReady === 'no' || monthlyBenefitAssumption < monthlyRefund * 1.1) {
    repaymentRisk = 'high';
  } else if (input.counterpartReady === 'partial' || monthlyBenefitAssumption < monthlyRefund * 1.35) {
    repaymentRisk = 'moderate';
  }

  const outputLiftByDomain: Partial<Record<TechnicalDomainLabel, string>> = {
    'Processing and preservation': 'Indicative 20%–40% spoilage reduction & faster batch drying turnaround',
    'Packaging and labeling': 'Indicative 2×–3× retail shelf-life extension under humid storage',
    Woodworking: 'Indicative 30%–50% faster edge-banding & panel finishing throughput',
    'Metals and fabrication': 'Indicative 2×+ job capacity & reduced outsourced cutting cost',
    'Digital operations': 'Faster daily checkout & real-time stock loss visibility',
    'Lab testing and quality': 'Certified moisture/pH/microbial proof required for retail & FDA compliance'
  };

  return {
    requestedAmount,
    refundMonths,
    monthlyRefund,
    graceMonths,
    monthlyBenefitAssumption,
    indicativePaybackMonths,
    threeYearNetCashflow,
    estimatedOutputLiftRange:
      (input.primaryDomain && outputLiftByDomain[input.primaryDomain]) ||
      'Indicative productivity & quality improvement — quantify during TNA Form 4',
    repaymentRisk,
    caveat:
      'Indicative estimate only based on your entered cost and monthly gain/savings assumption. Confirm exact ROI in your 5-year projected Financial Statements before RTEC.'
  };
}

/**
 * Builds a tailored Web Market Research & DOST Proposal Impact Guide explaining
 * how the recommended technology addresses the MSME's specific bottleneck, what
 * to highlight in their DOST SETUP Project Proposal, and non-identifying web
 * research links to compare current supplier prices and specs online.
 */
export function buildMarketResearchBrief(input: {
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
  classification: TechnicalClassification;
  equipmentShortlist: readonly ScopedSupplierMatch[];
  publicCategory: string;
  publicProvince: string;
}): MarketResearchBrief {
  const { assessment, classification, equipmentShortlist, publicCategory, publicProvince } = input;
  const g = assessment?.answers?.guided;
  const product = g?.product?.trim() || classification.businessSector.toLowerCase();
  const topLead = equipmentShortlist[0];
  const domain = classification.primaryDomain;

  const howItHelpsBusiness: string[] = [];
  if (domain === 'Processing and preservation') {
    howItHelpsBusiness.push(
      `Controls drying/processing temperature and airflow for ${product}, cutting weather spoilage during rain or high humidity.`,
      `Standardizes batch quality and moisture consistency so orders fulfill predictably instead of stalling on sun-drying delays.`,
      `Reduces manual re-handling and waste per batch, directly strengthening monthly cash flow for 3- to 5-year 0% interest SETUP repayment.`
    );
  } else if (domain === 'Packaging and labeling') {
    howItHelpsBusiness.push(
      `Extends shelf life of ${product} with moisture-barrier vacuum sealing to protect against humid coastal storage.`,
      `Upgrades retail presentation and FDA-ready labeling so you can supply supermarkets, pasalubong centers, and regional buyers.`
    );
  } else if (domain === 'Woodworking') {
    howItHelpsBusiness.push(
      `Automates PVC edge banding and panel finishing for ${product}, accelerating turnaround time compared to manual application.`,
      `Delivers cleaner, durable edges that reduce rework and allow higher-volume modular kitchen or furniture contracts.`
    );
  } else if (domain === 'Metals and fabrication') {
    howItHelpsBusiness.push(
      `Increases cutting/marking precision and production speed for ${product}, enabling higher-margin signage, acrylic, or metal orders.`,
      `Reduces material scrap and lets your shop take on commercial B2B jobs without outsourcing cutting work.`
    );
  } else if (domain === 'Digital operations') {
    howItHelpsBusiness.push(
      `Replaces manual notebooks with automated POS sales tracking and live stock alerts for ${product}.`,
      `Generates clean daily revenue and inventory records that strengthen financial statements for DOST and bank reviews.`
    );
  } else {
    howItHelpsBusiness.push(
      `Directly targets your reported bottleneck (“${classification.observedGap}”) with DOST-guided technical upgrading.`,
      `Pairs equipment or lab verification with provincial specialist support so capital spending matches verified workshop capacity.`
    );
  }

  if (topLead) {
    howItHelpsBusiness.push(
      `Reference benchmark: ${topLead.supplier} (${topLead.model}) — verify electrical load, actual throughput for ${product}, and written island warranty before buying.`
    );
  }

  const proposalPoints = [
    `Profit & Payback Impact: Quantify how cutting spoilage or boosting batch speed for ${product} covers the 0% interest SETUP monthly refund after the 1-year grace period.`,
    `Employment & Community Impact: State how many local workers will be hired or retained and which local farmers, fishers, or suppliers benefit.`,
    `Technical & Supplier Proof: Attach 3 written competitive supplier quotations comparing landed ${publicProvince} freight, installation, and after-sales repair terms.`,
    `Compliance Readiness: Upload DTI/SEC/CDA, BIR Form 2303, current Mayor’s Permit, historical/projected Financial Statements, and waste disposal plan.`
  ];

  // Strictly non-identifying web search URLs (zero PII: only category + province + specs)
  const phQuery = encodeURIComponent(`${publicCategory} supplier Philippines price specifications`);
  const mimaropaQuery = encodeURIComponent(`${publicCategory} supplier delivery ${publicProvince} Philippines warranty`);
  const webResearchLinks: { label: string; url: string; note: string }[] = [
    {
      label: `Web search: ${publicCategory} suppliers & PHP pricing`,
      url: `https://www.google.com/search?q=${phQuery}`,
      note: 'Compare live Philippine supplier models, electrical load, and indicative pricing on the web.'
    },
    {
      label: `Web search: ${publicProvince} freight & after-sales warranty`,
      url: `https://www.google.com/search?q=${mimaropaQuery}`,
      note: 'Check provincial shipping, commissioning, and repair support before requesting 3 formal quotations.'
    }
  ];

  for (const lead of equipmentShortlist.slice(0, 2)) {
    if (lead.sources[0]) {
      webResearchLinks.push({
        label: `Verified lead: ${lead.supplier} (${lead.model})`,
        url: lead.sources[0],
        note: `Checked ${lead.checkedAt} · ${lead.category} (${lead.base}).`
      });
    }
  }

  return {
    headline: `How ${publicCategory} supports ${product} & your DOST SETUP proposal`,
    howItHelpsBusiness,
    proposalPoints,
    webResearchLinks
  };
}

/**
 * Evaluates live 3-dimension readiness (Technical Feasibility, Supplier Coverage,
 * and Document Readiness) with explicit checks driving every flag.
 */
export function evaluateCaseReadiness(input: {
  application: SetupApplication;
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
}): CaseDecisionAnalytics {
  const { application, profile, assessment } = input;
  const g = assessment?.answers?.guided;
  const classification = application.classification ?? classifyMsmeConcern({ profile, assessment });

  // 1. Technical Feasibility Dimension
  const techChecks: ReadinessCheckItem[] = [];
  if (classification.status === 'needs-classification') {
    techChecks.push({
      label: 'Technical classification',
      status: 'missing',
      detail: 'Sector and technical domain still need PSTO confirmation.'
    });
  } else {
    techChecks.push({
      label: 'Technical classification',
      status: 'pass',
      detail: `${classification.businessSector} · ${classification.primaryDomain} (${classification.referralTier} referral).`
    });
  }

  const powerText = (g?.availablePower ?? '').toLowerCase();
  if (!powerText) {
    techChecks.push({
      label: 'Electrical power check',
      status: 'missing',
      detail: 'Available voltage/phase is not yet recorded from TNA.'
    });
  } else if (/(unreliable|fluctuat|limited|none|not sure)/i.test(powerText)) {
    techChecks.push({
      label: 'Electrical power check',
      status: 'warn',
      detail: `Power flagged as "${g?.availablePower}" — verify circuit breaker & voltage load before equipment purchase.`
    });
  } else {
    techChecks.push({
      label: 'Electrical power check',
      status: 'pass',
      detail: `Recorded power: ${g?.availablePower} (confirm kW draw against shortlisted model).`
    });
  }

  const env = g?.environmentalConditions ?? [];
  if (env.some((c) => /(humid|rain|flood|heat|dust)/i.test(c))) {
    techChecks.push({
      label: 'Site & environmental resilience',
      status: 'warn',
      detail: `Site conditions (${env.join(', ')}) require enclosed installation and raised/protected controls.`
    });
  } else if (g?.workspace) {
    techChecks.push({
      label: 'Site & environmental resilience',
      status: 'pass',
      detail: `Workspace recorded as ${g.workspace}.`
    });
  } else {
    techChecks.push({
      label: 'Site & environmental resilience',
      status: 'missing',
      detail: 'Workspace layout and environmental conditions not yet verified.'
    });
  }

  if (g?.wasteDisposalReady === 'needs-plan') {
    techChecks.push({
      label: 'Waste disposal readiness',
      status: 'warn',
      detail: 'Waste disposal plan is still needed before RTEC technical endorsement.'
    });
  } else if (g?.wasteDisposalReady === 'compliant' || g?.wasteDisposalReady === 'na') {
    techChecks.push({
      label: 'Waste disposal readiness',
      status: 'pass',
      detail: 'Waste management requirement addressed for this process.'
    });
  } else {
    techChecks.push({
      label: 'Waste disposal readiness',
      status: 'missing',
      detail: 'Confirm waste handling compliance during on-site TNA.'
    });
  }

  const techPass = techChecks.filter((c) => c.status === 'pass').length;
  const techMissing = techChecks.filter((c) => c.status === 'missing').length;
  const techScore = Math.round(((techPass + techChecks.filter((c) => c.status === 'warn').length * 0.5) / techChecks.length) * 100);
  const technicalFeasibility: ReadinessDimension = {
    status: techMissing > 0 ? 'flagged' : techChecks.some((c) => c.status === 'warn') ? 'needs-verification' : 'ready',
    score: techScore,
    summary:
      techMissing > 0
        ? `${techMissing} technical TNA check(s) missing.`
        : techChecks.some((c) => c.status === 'warn')
          ? 'Viable pending on-site utility/site verification.'
          : 'Site power, layout, and classification checks satisfied.',
    checks: techChecks
  };

  // 2. Supplier Coverage Dimension (canvassing leads separate from formal uploaded quotes)
  const pinnedEquipment = (application.canvassingShortlist ?? []).filter((s) => s.kind === 'equipment');
  const supplierChecks: ReadinessCheckItem[] = [];

  if (pinnedEquipment.length >= 3) {
    supplierChecks.push({
      label: 'Canvassing shortlist (3 equipment leads)',
      status: 'pass',
      detail: `${pinnedEquipment.length} distinct equipment suppliers pinned for canvassing.`
    });
  } else if (pinnedEquipment.length > 0) {
    supplierChecks.push({
      label: 'Canvassing shortlist (3 equipment leads)',
      status: 'warn',
      detail: `${pinnedEquipment.length} of 3 recommended equipment canvassing leads pinned (service referrals excluded).`
    });
  } else {
    supplierChecks.push({
      label: 'Canvassing shortlist (3 equipment leads)',
      status: 'missing',
      detail: 'No equipment canvassing leads pinned yet from Market Scoping.'
    });
  }

  const quoteRequiredCount = pinnedEquipment.filter((s) => s.pricePhp.min === null).length;
  supplierChecks.push({
    label: 'Written pricing confirmation',
    status: pinnedEquipment.length === 0 ? 'missing' : quoteRequiredCount > 0 ? 'warn' : 'pass',
    detail:
      pinnedEquipment.length === 0
        ? 'Pin suppliers first to track written price quotations.'
        : quoteRequiredCount > 0
          ? `${quoteRequiredCount} pinned lead(s) require written price confirmation.`
          : 'All pinned leads have published reference prices (still confirm formal quote validity).'
  });

  const unconfirmedFreight = pinnedEquipment.filter(
    (s) => !s.documentedProvincialCoverage || /(unconfirmed|unpublished|confirm)/i.test(s.delivery)
  ).length;
  supplierChecks.push({
    label: 'Provincial delivery & commissioning',
    status: pinnedEquipment.length === 0 ? 'missing' : unconfirmedFreight > 0 ? 'warn' : 'pass',
    detail:
      pinnedEquipment.length === 0
        ? 'Provincial delivery coverage not yet evaluated.'
        : unconfirmedFreight > 0
          ? `${unconfirmedFreight} pinned lead(s) have unconfirmed MIMAROPA freight/commissioning terms.`
          : 'Documented provincial delivery terms available for pinned leads.'
  });

  const unconfirmedWarranty = pinnedEquipment.filter((s) => !s.publishedWarranty).length;
  supplierChecks.push({
    label: 'After-sales warranty & parts support',
    status: pinnedEquipment.length === 0 ? 'missing' : unconfirmedWarranty > 0 ? 'warn' : 'pass',
    detail:
      pinnedEquipment.length === 0
        ? 'After-sales warranty not yet evaluated (repairs belong to supplier, not DOST).'
        : unconfirmedWarranty > 0
          ? `${unconfirmedWarranty} pinned lead(s) lack published written warranty / island field service terms.`
          : 'Warranty and after-sales support advertised on all pinned leads; request written SLA.'
  });

  const supPass = supplierChecks.filter((c) => c.status === 'pass').length;
  const supMissing = supplierChecks.filter((c) => c.status === 'missing').length;
  const supScore = Math.round(
    ((supPass + supplierChecks.filter((c) => c.status === 'warn').length * 0.45) / supplierChecks.length) * 100
  );
  const supplierCoverage: ReadinessDimension = {
    status: pinnedEquipment.length === 0 ? 'flagged' : supMissing > 0 || supplierChecks.some((c) => c.status === 'warn') ? 'needs-verification' : 'ready',
    score: supScore,
    summary:
      pinnedEquipment.length === 0
        ? 'No equipment suppliers pinned for canvassing yet.'
        : `${pinnedEquipment.length} equipment lead(s) pinned; confirm written quote, freight, and warranty terms.`,
    checks: supplierChecks
  };

  // 3. Document Readiness Dimension
  const requiredDocs = application.documents.filter((d) => d.required && d.status !== 'not-applicable');
  const verifiedDocs = requiredDocs.filter((d) => d.status === 'verified');
  const submittedOrVerified = requiredDocs.filter((d) => d.status === 'verified' || d.status === 'submitted');
  const missingDocs = requiredDocs.filter((d) => d.status === 'missing');
  const formalQuotesDoc = application.documents.find((d) => d.key === 'supplier-quotes-3');

  const docChecks: ReadinessCheckItem[] = [
    {
      label: 'Required SETUP documents',
      status: missingDocs.length === 0 ? 'pass' : submittedOrVerified.length >= Math.ceil(requiredDocs.length * 0.5) ? 'warn' : 'missing',
      detail: `${verifiedDocs.length} verified · ${submittedOrVerified.length}/${requiredDocs.length} submitted (${missingDocs.length} missing).`
    },
    {
      label: 'Formal 3 supplier quotations (checklist)',
      status:
        formalQuotesDoc?.status === 'verified'
          ? 'pass'
          : formalQuotesDoc?.status === 'submitted'
            ? 'warn'
            : 'missing',
      detail:
        formalQuotesDoc?.status === 'verified'
          ? 'Formal 3 quotations verified by DOST (tracked separately from canvassing pins).'
          : formalQuotesDoc?.status === 'submitted'
            ? `Quotations submitted (${formalQuotesDoc.fileName || formalQuotesDoc.reference || 'awaiting DOST verification'}).`
            : 'Formal written 3-supplier quotations not yet uploaded to checklist.'
    },
    {
      label: 'SETUP Project Proposal',
      status: application.proposal?.executiveSummary ? 'pass' : 'missing',
      detail: application.proposal?.executiveSummary
        ? '5-aspect SETUP Project Proposal drafted and ready for staff inspection.'
        : 'SETUP Project Proposal has not been drafted yet.'
    },
    {
      label: 'Physical hard-copy dossier at PSTO',
      status: application.hardCopySubmitted ? 'pass' : 'warn',
      detail: application.hardCopySubmitted
        ? 'Physical hard-copy requirements received at PSTO.'
        : 'Hard-copy dossier at PSTO still pending (required before Regional Office endorsement).'
    }
  ];

  const docScore = requiredDocs.length
    ? Math.round(
        ((verifiedDocs.length + (submittedOrVerified.length - verifiedDocs.length) * 0.6) / requiredDocs.length) * 80 +
          (application.proposal?.executiveSummary ? 10 : 0) +
          (application.hardCopySubmitted ? 10 : 0)
      )
    : 0;

  const documentReadiness: ReadinessDimension = {
    status:
      missingDocs.length === 0 && Boolean(application.hardCopySubmitted)
        ? 'ready'
        : missingDocs.length > 3
          ? 'flagged'
          : 'needs-verification',
    score: Math.min(100, docScore),
    summary: `${verifiedDocs.length}/${requiredDocs.length} verified · ${missingDocs.length} missing · hard copy ${application.hardCopySubmitted ? 'received' : 'pending'}.`,
    checks: docChecks
  };

  return {
    applicationId: application.id,
    businessName: application.businessName,
    stage: application.stage,
    classification,
    technicalFeasibility,
    supplierCoverage,
    documentReadiness,
    updatedAt: application.updatedAt
  };
}
