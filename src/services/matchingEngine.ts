import type {
  AssessmentAnswers,
  AssistanceNeedType,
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
  dostProgram: string;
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
    dostProgram: 'DOST Digital Readiness & Training',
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
    dostProgram: 'DOST-MIMAROPA Innovation & SUC Digitalization / MPEX',
    description: 'A simple inventory and production tracking system (including MIMAROPA SUC-developed tools) for monitoring stock levels, product movement, and reorder points.',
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
    dostProgram: 'SETUP Financial Readiness',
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
    dostProgram: 'DOST Digital Market Enablement',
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
    title: 'E-commerce Enablement & oneStore.ph Onboarding',
    category: 'Sales',
    dostProgram: 'DOST oneStore.ph & Digital Market Enablement',
    description:
      'An online product catalogue and DOST oneStore.ph hub/kiosk onboarding workflow so regional MSMEs and SETUP cooperators reach buyers across the Philippines.',
    benefits: ['Access to DOST oneStore.ph regional hubs & kiosks', 'Convenient online product discovery', 'Wider national & institutional buyer reach'],
    costMin: 0, costMax: 25000, needsInternet: true, minMaturity: 2, phase: 2, weeks: 4,
    prerequisites: 'Product photos, updated pricing, and a delivery / payment arrangement.',
    infrastructure: 'Reliable internet, product photography, packaging and courier access.',
    skills: 'Order handling, customer service and basic digital payments.',
    maintenance: 'Regular inventory updates and inquiry replies.',
    industries: ['Retail', 'Food Processing', 'Agriculture', 'Manufacturing'],
    need: (a: AssessmentAnswers): Need => {
      const wantsDigital = a.guided?.assistanceTypes?.includes('digital-tools');
      if (a.onlinePresence === 'ecommerce' && !wantsDigital) return none;
      if (!wantsDigital && !(a.goals.includes('online') || a.goals.includes('sales'))) return none;
      return {
        score: wantsDigital ? 44 : 30,
        reasons: [
          wantsDigital
            ? 'You requested digital tools & e-commerce support (including DOST oneStore.ph).'
            : 'You want to expand online or increase sales and can onboard onto DOST oneStore.ph.'
        ]
      };
    }
  },
  {
    id: 'quality',
    title: 'Quality Monitoring Tools',
    category: 'Production',
    dostProgram: 'RSTL / OneLab & cGMP Support',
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
    dostProgram: 'MPEX / CAPE Consultancy & SETUP Screening',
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
    dostProgram: 'DOST Digital Readiness',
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
    dostProgram: 'DOST Digital Readiness',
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
    dostProgram: 'SETUP 4.0 iFund',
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
    dostProgram: 'SETUP 4.0 & Packaging / ITDI',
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
    dostProgram: 'SETUP 4.0 iFund',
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
  },
  {
    id: 'pos-system',
    title: 'MSME Point-of-Sale (POS) & Receipt System',
    category: 'Sales & Records',
    dostProgram: 'DOST Digital & POS Assistance',
    description:
      'Low-cost tablet or terminal POS system for faster counter checkout, automatic daily sales summaries, and BIR-aligned record keeping.',
    benefits: ['Accurate daily sales logs', 'Faster customer checkout', 'Simplifies financial statements for DOST'],
    costMin: 3000, costMax: 15000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 2,
    prerequisites: 'Product price list and basic receipt/sales workflow.',
    infrastructure: 'Android tablet or desktop PC with optional thermal receipt printer.',
    skills: 'Basic cashiering and daily cash-out training.',
    maintenance: 'Weekly backup of sales database.',
    industries: ['Retail', 'Food Processing', 'Services', 'Tourism and Hospitality'],
    need: (a: AssessmentAnswers): Need => {
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      const mentionsPos = /\b(pos|point of sale|cashier|receipt|checkout|walk[- ]?in)\b/.test(text);
      if (!mentionsPos && !(a.accountingMethod === 'manual' && a.goals.includes('sales'))) return none;
      return {
        score: mentionsPos ? 42 : 30,
        reasons: [
          mentionsPos
            ? 'Your workflow mentions point-of-sale checkout or receipt tracking.'
            : 'Manual sales tracking limits visibility as order volume grows.'
        ]
      };
    }
  },
  {
    id: 'laser-signage-unit',
    title: 'CO₂ / Fiber Laser Cutter & Large-Format Fabrication Unit',
    category: 'Fabrication & Signage Equipment',
    dostProgram: 'SETUP 4.0 iFund',
    description:
      'Industrial laser cutting/engraving system and large-format printer for in-house acrylic, metal signage, decals, and custom fabrication without Manila outsourcing.',
    benefits: ['Eliminates costly Manila outsourcing', 'Higher margin on custom acrylic/metal orders', 'Faster turnaround for local dealers'],
    costMin: 150000, costMax: 1500000, needsInternet: false, minMaturity: 2, phase: 2, weeks: 8,
    prerequisites: 'Dedicated workshop bay, 220V dedicated line with exhaust/chiller, and 3 supplier quotations.',
    infrastructure: 'Enclosed ventilated workshop with stable power and fume extraction.',
    skills: 'Vector CAD layout, laser safety, and preventive lens/chiller maintenance.',
    maintenance: 'Weekly optics cleaning, water chiller check, and scrap acrylic/metal segregation.',
    industries: ['Manufacturing', 'Metals and Engineering', 'Services', 'Information Technology'],
    need: (a: AssessmentAnswers): Need => {
      const guided = a.guided;
      if (!guided) return none;
      const text = [guided.product, guided.process, guided.bottleneck, guided.equipment].join(' ').toLowerCase();
      if (!/\b(acrylic|laser|decal|sticker|signage|plate|engrav|cnc|metal cut|large format)\b/.test(text)) return none;
      return {
        score: 48,
        reasons: ['Your production bottleneck involves signage, acrylic, decal, or precision metal cutting.']
      };
    }
  },
  {
    id: 'rstl-lab-testing',
    title: 'RSTL Shelf-Life, Moisture & pH Laboratory Testing',
    category: 'Quality & Standards',
    dostProgram: 'DOST RSTL / OneLab',
    description:
      'Accredited physicochemical, pH, moisture, and microbiological testing through DOST-MIMAROPA RSTL / OneLab to certify shelf life and nutrition facts.',
    benefits: ['Certified shelf-life and pH data', 'Required for FDA-LTO and supermarket entry', 'Single-touchpoint OneLab referral'],
    costMin: 2500, costMax: 12000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 3,
    prerequisites: 'Sealed product samples conforming to RSTL quantity and labeling guidelines.',
    infrastructure: 'No equipment needed; samples submitted via PSTO / RSTL.',
    skills: 'Basic sample preparation and batch coding.',
    maintenance: 'Periodic re-testing when recipes or packaging change.',
    industries: ['Food Processing', 'Agriculture', 'Health and Wellness'],
    need: (a: AssessmentAnswers): Need => {
      const explicit = a.guided?.assistanceTypes?.includes('lab-testing');
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      if (!explicit && !/\b(ph|shelf[- ]?life|test|lab|microb|mold|spoil|nutrition|fda|moisture|pagsusuri)\b/.test(text)) return none;
      return {
        score: explicit ? 56 : 38,
        reasons: [
          explicit
            ? 'You explicitly requested laboratory testing & shelf-life analysis (RSTL / OneLab).'
            : 'Your process notes shelf life, moisture, spoilage, pH, or food safety verification.'
        ]
      };
    }
  },
  {
    id: 'packaging-labeling',
    title: 'DOST-ITDI Packaging & FDA-Compliant Labeling Assistance',
    category: 'Packaging & Labeling',
    dostProgram: 'DOST-ITDI Packaging Technology Division',
    description:
      'Professional label layout, FDA mandatory labeling compliance, and moisture-barrier packaging material specification without needing to buy heavy factory machinery.',
    benefits: ['FDA-compliant mandatory label elements', 'Stronger retail & pasalubong shelf appeal', 'Better moisture & transport protection'],
    costMin: 2000, costMax: 20000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 4,
    prerequisites: 'Product sample, ingredient list, net weight, and current packaging details.',
    infrastructure: 'No factory machinery needed; design and spec guidance handled via PSTO / ITDI.',
    skills: 'Coordination with label printer or pouch converter.',
    maintenance: 'Update label artwork whenever formulation or nutrition facts change.',
    industries: ['Food Processing', 'Agriculture', 'Gifts, Decors, and Handicrafts', 'Health and Wellness'],
    need: (a: AssessmentAnswers): Need => {
      const explicit = a.guided?.assistanceTypes?.includes('packaging');
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      if (!explicit && !/\b(label|labeling|packaging design|fda label|pouch design|tatak|disenyo ng packaging)\b/.test(text)) return none;
      return {
        score: explicit ? 56 : 38,
        reasons: [
          explicit
            ? 'You requested packaging & FDA-compliant labeling assistance.'
            : 'Your concern highlights packaging presentation or FDA labeling compliance.'
        ]
      };
    }
  },
  {
    id: 'food-safety-training',
    title: 'Food Safety (cGMP / HACCP) & Technical Skills Training',
    category: 'Training & Compliance',
    dostProgram: 'DOST-MIMAROPA Food Safety & S&T Training',
    description:
      'Hands-on training and coaching on Good Manufacturing Practices (cGMP), sanitation standard operating procedures, HACCP basics, and operator skills through PSTO and regional specialists.',
    benefits: ['Prepares staff for FDA-LTO and LGU sanitation audits', 'Cuts contamination and batch rejections', 'Low-to-zero cost capacity building'],
    costMin: 0, costMax: 8000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 2,
    prerequisites: 'List of participating owners/staff and target compliance goal.',
    infrastructure: 'No machinery required; delivered via PSTO workshop or on-site coaching.',
    skills: 'Open to all staff levels.',
    maintenance: 'Annual refresher and daily sanitation checklists.',
    need: (a: AssessmentAnswers): Need => {
      const explicit = a.guided?.assistanceTypes?.includes('training-food-safety');
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      if (!explicit && !/\b(cgmp|haccp|food safety|sanitation|training|workshop|pagsasanay|seminar)\b/.test(text)) return none;
      return {
        score: explicit ? 56 : 40,
        reasons: [
          explicit
            ? 'You requested food safety (cGMP / HACCP) or technical skills training.'
            : 'Your concern mentions food safety, cGMP/HACCP compliance, or staff training.'
        ]
      };
    }
  },
  {
    id: 'technical-consultancy',
    title: 'MPEX / CAPE On-Site Technical & Productivity Consultancy',
    category: 'Technical Consultancy',
    dostProgram: 'DOST MPEX / CAPE Consultancy',
    description:
      'Specialist diagnostic visit (industrial engineers for manufacturing via MPEX, or agri/aqua specialists via CAPE) to fix plant layout, workflow bottlenecks, waste, or farm yield without immediately purchasing equipment.',
    benefits: ['Actionable plant-layout and process improvements', 'Reduces rework, delays, and raw-material waste', 'Objective expert roadmap before spending on machines'],
    costMin: 0, costMax: 10000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 4,
    prerequisites: 'Brief workflow summary and schedule for PSTO/consultant site visit.',
    infrastructure: 'Uses your existing facility; no equipment purchase required upfront.',
    skills: 'Owner and key supervisor participation during site walk-through.',
    maintenance: 'Follow-up review after implementing recommended workflow adjustments.',
    need: (a: AssessmentAnswers): Need => {
      const explicit = a.guided?.assistanceTypes?.includes('consultancy');
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      if (!explicit && !/\b(mpex|cape|consult|consultancy|plant layout|workflow audit|konsultasyon)\b/.test(text)) return none;
      return {
        score: explicit ? 56 : 38,
        reasons: [
          explicit
            ? 'You requested technical or productivity consultancy (MPEX / CAPE).'
            : 'Your concern points to workflow, plant layout, or specialist technical advice.'
        ]
      };
    }
  },
  {
    id: 'patent-ip-tapi',
    title: 'Patent, Utility Model & Trademark IP Filing Assistance',
    category: 'Intellectual Property',
    dostProgram: 'DOST-TAPI IP Assistance (National Referral)',
    description:
      'Guided intellectual property prior-art search, patent/utility-model/industrial-design drafting, and IPOPHL filing support facilitated through DOST-TAPI and your local PSTO.',
    benefits: ['Protects your brand name, invention, or unique product design legally', 'Prior-art search reduces rejected IP filings', 'Official DOST-TAPI referral outside SETUP loans'],
    costMin: 0, costMax: 15000, needsInternet: false, minMaturity: 1, phase: 1, weeks: 6,
    prerequisites: 'Written description/drawings of the invention, brand mark, or design and disclosure timeline.',
    infrastructure: 'No equipment or factory setup needed; documentation submitted via PSTO / DOST-TAPI.',
    skills: 'Basic documentation of what makes your product, process, or logo distinct.',
    maintenance: 'Track IPOPHL examination deadlines and trademark renewals.',
    need: (a: AssessmentAnswers): Need => {
      const explicit = a.guided?.assistanceTypes?.includes('patent-ip');
      const text = [a.guided?.product, a.guided?.process, a.guided?.bottleneck, a.guided?.equipment].join(' ').toLowerCase();
      if (!explicit && !/\b(patent|utility model|trademark|copyright|intellectual property|ipophl|\bip\b)\b/.test(text)) return none;
      return {
        score: explicit ? 60 : 48,
        reasons: [
          explicit
            ? 'You requested patent, utility model, trademark, or IP filing assistance (DOST-TAPI).'
            : 'Your assessment mentions intellectual property, patenting, or trademark protection.'
        ]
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

const catalogByAssistance: Record<AssistanceNeedType, readonly string[]> = {
  equipment: ['cabinet-dryer', 'vacuum-packaging', 'food-mill', 'laser-signage-unit'],
  'patent-ip': ['patent-ip-tapi'],
  'lab-testing': ['rstl-lab-testing'],
  packaging: ['packaging-labeling'],
  'training-food-safety': ['food-safety-training'],
  consultancy: ['technical-consultancy'],
  'digital-tools': ['ecommerce', 'digital-skills', 'inventory', 'bookkeeping', 'online-presence', 'data-insights', 'cyber-backup', 'pos-system']
};

export function recommendationMatchesAssistance(techId: string, needs?: readonly AssistanceNeedType[]): boolean {
  return !needs?.length || needs.some((need) => Object.hasOwn(catalogByAssistance, need) && catalogByAssistance[need].includes(techId));
}

export function matchTechnologies(answers: AssessmentAnswers, industry = ''): MatchResult[] {
  const results: MatchResult[] = [];

  const requested = answers.guided?.assistanceTypes;
  for (const item of CATALOG) {
    if (!recommendationMatchesAssistance(item.id, requested)) continue;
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
      if (answers.guided.rawMaterialSupply === 'constrained') {
        score -= 6;
        warnings.push('Raw material supply reported as constrained; verify continuous supply before equipment scale-up.');
      }
      if (answers.guided.wasteDisposalReady === 'needs-plan') {
        warnings.push('Waste disposal system plan is required prior to DOST SETUP RTEC endorsement.');
      }
      if (answers.guided.counterpartEquityReady === 'no') {
        score -= 4;
        warnings.push('Working capital / counterpart equity not yet ready; DOST SETUP requires MSME counterpart for installation and materials.');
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
      dostProgram: item.dostProgram,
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

  if (results.length === 0 && !requested?.length) {
    const fallback = CATALOG.find((c) => c.id === 'cyber-backup')!;
    return [
          {
            techId: fallback.id, title: fallback.title, category: fallback.category, dostProgram: fallback.dostProgram,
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

  const ranked = results.sort((x, y) => y.fitScore - x.fitScore);
  const primaryMatches = new Set((requested ?? []).map((track) => ranked.find((item) =>
    Object.hasOwn(catalogByAssistance, track) && catalogByAssistance[track].includes(item.techId)
  )?.techId));
  return [...ranked.filter((item) => primaryMatches.has(item.techId)), ...ranked.filter((item) => !primaryMatches.has(item.techId))].slice(0, 8).sort((x, y) => y.fitScore - x.fitScore);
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
