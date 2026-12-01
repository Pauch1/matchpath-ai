import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import {
  createDefaultSetupChecklist,
  createEmptyRtecScorecard,
  estimateSetupRefund
} from '../src/services/dostWorkflow.ts';
import { classifyMsmeConcern, scopeMarketLeads } from '../src/services/marketScoping.ts';
import type { AccountStatus, UserProfile, UserRole } from '../src/types/auth';
import type {
  AssessmentRecord,
  AssistanceProgramCall,
  BusinessProfile,
  DirectoryEntry,
  ExpertCase,
  KnowledgeDoc,
  MsmeNotification,
  SetupApplication,
  TechnologyRecommendation,
  VerifiedSupplierRating
} from '../src/types/workspace';

export type StoredUser = UserProfile & {
  passwordHash: string;
};

export type LocalDatabase = {
  version: 1;
  users: StoredUser[];
  businessProfiles: BusinessProfile[];
  assessments: AssessmentRecord[];
  technologyRecommendations: TechnologyRecommendation[];
  expertCases: ExpertCase[];
  setupApplications: SetupApplication[];
  directory: DirectoryEntry[];
  knowledgeBase: KnowledgeDoc[];
  supplierRatings?: Record<string, VerifiedSupplierRating>;
  programCalls?: AssistanceProgramCall[];
  notifications?: MsmeNotification[];
};

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')): string {
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSeedDatabase(): LocalDatabase {
  const now = '2026-11-30T08:00:00.000Z';
  const defaultPassword = hashPassword('DemoUser#2026');

  const users: StoredUser[] = [
    {
      uid: 'user-admin',
      fullName: 'Admin User',
      organization: 'DOST-MIMAROPA PSTO-Romblon',
      email: 'admin.demo@matchpath.test',
      role: 'admin' satisfies UserRole,
      status: 'active' satisfies AccountStatus,
      passwordHash: defaultPassword,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: 'user-dost',
      fullName: 'Jose Reyes',
      organization: 'DOST-MIMAROPA PSTO-Romblon',
      email: 'dost.demo@matchpath.test',
      role: 'dost' satisfies UserRole,
      status: 'active' satisfies AccountStatus,
      passwordHash: defaultPassword,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: 'user-expert',
      fullName: 'Dr. Elena Cruz',
      organization: 'MinSU Food Processing Lab',
      email: 'expert.demo@matchpath.test',
      role: 'expert' satisfies UserRole,
      status: 'active' satisfies AccountStatus,
      passwordHash: defaultPassword,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: 'user-msme',
      fullName: 'Maria Santos',
      organization: 'Romblon Dried Mango Co.',
      email: 'msme.demo@matchpath.test',
      role: 'msme' satisfies UserRole,
      status: 'active' satisfies AccountStatus,
      passwordHash: defaultPassword,
      createdAt: now,
      updatedAt: now
    },
    {
      uid: 'user-msme-sample',
      fullName: 'Lito Mendoza',
      organization: 'Island Harvest Foods',
      email: 'island.harvest@matchpath.test',
      role: 'msme' satisfies UserRole,
      status: 'active' satisfies AccountStatus,
      passwordHash: defaultPassword,
      createdAt: now,
      updatedAt: now
    }
  ];

  const businessProfiles: BusinessProfile[] = [
    {
      ownerUid: 'user-msme-sample',
      businessName: 'Island Harvest Foods',
      ownerName: 'Lito Mendoza',
      email: 'island.harvest@matchpath.test',
      phone: '0917 555 0142',
      address: 'Brgy. Dapawan, Odiongan, Romblon',
      industry: 'Food Processing',
      employeeCount: 8,
      yearsOperating: 4,
      annualRevenueRange: '₱300,001–₱3,000,000',
      description: 'Produces sun-dried mango slices and root-crop chips for local provincial stores.',
      technologyUsed: ['Smartphone', 'Social media', 'Production equipment'],
      filipinoOwned: true,
      registrationType: 'DTI',
      hasLguPermit: true,
      hasFdaLto: 'in-progress',
      priorDostAssistance: false,
      createdAt: now,
      updatedAt: now
    }
  ];

  const assessments: AssessmentRecord[] = [
    {
      id: 'assessment-sample-1',
      ownerUid: 'user-msme-sample',
      businessName: 'Island Harvest Foods',
      industry: 'Food Processing',
      overallScore: 52,
      submittedAt: '2026-11-30T09:15:00.000Z',
      answers: {
        digitalMaturity: 2,
        inventoryManagement: 'manual',
        accountingMethod: 'spreadsheet',
        onlinePresence: 'social',
        productionChallenges: ['quality', 'slow'],
        connectivity: 'limited',
        budgetRange: 'medium',
        goals: ['quality', 'productivity'],
        guided: {
          version: 1,
          product: 'Dried mango packs',
          process: 'Slice ripe mangoes, soak, sun-dry on trays, and seal in pouches.',
          bottleneck: 'Inconsistent drying and spoilage when rain or high humidity hits.',
          equipment: 'Open sun-drying racks and manual impulse sealer',
          capacity: { amount: 25, unit: 'kg', period: 'Batch' },
          availablePower: 'Standard outlet available',
          workspace: 'Shared workspace',
          environmentalConditions: ['High humidity', 'Heavy rain or flooding'],
          budgetPhp: 42000,
          rawMaterialSupply: 'seasonal',
          wasteDisposalReady: 'needs-plan',
          counterpartEquityReady: 'partial',
          followUps: [
            {
              id: 'food-quality-target',
              question: 'What must be consistent from batch to batch, such as dryness, weight, color, or shelf life?',
              answer: 'Target moisture below 15% and 4-month shelf life without mold.',
              origin: 'question-bank'
            }
          ]
        }
      }
    }
  ];

  const technologyRecommendations: TechnologyRecommendation[] = [
    {
      id: 'rec-sample-1',
      ownerUid: 'user-msme-sample',
      assessmentId: 'assessment-sample-1',
      techId: 'cabinet-dryer',
      title: 'Mechanical Cabinet Dryer',
      category: 'Food Processing Equipment',
      dostProgram: 'SETUP 4.0 iFund',
      description:
        'Enclosed heated-air cabinet dryer with controlled temperature and airflow for consistent batch drying independent of rain or humidity.',
      benefits: [
        'Consistent moisture content across batches',
        'Protected from rain, dust, and pests',
        'Shorter, predictable drying cycles'
      ],
      reasons: [
        'Your current process or bottleneck involves drying consistency.',
        'Site humidity or rain directly impacts open-air drying.',
        'Commonly relevant to the Food Processing sector.'
      ],
      priority: 'High',
      fitScore: 90,
      phase: 2,
      weeks: 6,
      prerequisites: 'Confirmed batch volume, moisture target, and electrical supply check.',
      costMin: 25000,
      costMax: 85000,
      estimatedCost: '₱25,000 – ₱85,000 (indicative)',
      feasibility: {
        budget: 'within',
        infrastructure: 'Dedicated indoor space with single-phase or 3-phase supply and exhaust ventilation.',
        skills: 'Basic tray loading, temperature monitoring, and sanitation routine.',
        maintenance: 'Clean trays after every batch; periodic fan, heater, and thermostat inspection.',
        warnings: ['Protect electrical controls and raised platforms against heavy rain or flooding.']
      },
      setupEstimate: estimateSetupRefund(85000, '₱300,001–₱3,000,000', 'partial'),
      reviewStatus: 'pending',
      createdAt: '2026-11-30T09:16:00.000Z'
    },
    {
      id: 'rec-sample-2',
      ownerUid: 'user-msme-sample',
      assessmentId: 'assessment-sample-1',
      techId: 'vacuum-packaging',
      title: 'Vacuum Sealer and Food-Grade Packaging Unit',
      category: 'Packaging Equipment',
      dostProgram: 'SETUP 4.0 & Packaging / ITDI',
      description:
        'Commercial tabletop vacuum or impulse sealer with moisture-barrier pouches to extend shelf life and meet retail labeling readiness.',
      benefits: ['Longer product shelf life', 'Reduced spoilage in humid storage', 'Retail-ready seal consistency'],
      reasons: [
        'Your workflow mentions packaging, sealing, or shelf-life consistency.',
        'Commonly relevant to the Food Processing sector.'
      ],
      priority: 'High',
      fitScore: 86,
      phase: 2,
      weeks: 4,
      prerequisites: 'Food-grade pouch sizing and FDA/BFAD labeling checklist.',
      costMin: 8000,
      costMax: 35000,
      estimatedCost: '₱8,000 – ₱35,000 (indicative)',
      feasibility: {
        budget: 'within',
        infrastructure: 'Clean dry packing table and standard 220V outlet.',
        skills: 'Short operator training on seal timing and pouch inspection.',
        maintenance: 'Wipe seal bar daily; replace Teflon tape and silicone strip periodically.',
        warnings: []
      },
      setupEstimate: estimateSetupRefund(35000, '₱300,001–₱3,000,000', 'partial'),
      reviewStatus: 'pending',
      createdAt: '2026-11-30T09:16:00.000Z'
    },
    {
      id: 'rec-sample-3',
      ownerUid: 'user-msme-sample',
      assessmentId: 'assessment-sample-1',
      techId: 'quality',
      title: 'Quality Monitoring Tools',
      category: 'Production',
      dostProgram: 'RSTL / OneLab & cGMP Support',
      description: 'Digital checklists and production logs to record quality checks and recurring defects.',
      benefits: ['Consistent quality records', 'Easier issue tracking', 'Better process visibility'],
      reasons: [
        'You identified product or service quality as a challenge.',
        'Improving quality is one of your goals.',
        'Commonly relevant to the Food Processing sector.'
      ],
      priority: 'High',
      fitScore: 80,
      phase: 2,
      weeks: 4,
      prerequisites: 'Defined quality standards or product specifications.',
      costMin: 2000,
      costMax: 35000,
      estimatedCost: '₱2,000 – ₱35,000 (indicative)',
      feasibility: {
        budget: 'within',
        infrastructure: 'Tablet or phone for checklists; measuring tools if applicable.',
        skills: 'Staff trained on the checklist routine.',
        maintenance: 'Daily logging and monthly review.',
        warnings: []
      },
      reviewStatus: 'pending',
      createdAt: '2026-11-30T09:16:00.000Z'
    }
  ];

  const expertCases: ExpertCase[] = [
    {
      id: 'case-sample-1',
      businessName: 'Island Harvest Foods',
      ownerUid: 'user-msme-sample',
      expertUid: 'user-expert',
      assessmentId: 'assessment-sample-1',
      title: 'Drying process consultation',
      description: 'Verify cabinet dryer electrical load, moisture target, and tray hygiene workflow in Odiongan.',
      category: 'Food Processing',
      status: 'pending',
      notes: '',
      createdBy: 'user-dost',
      createdAt: '2026-11-30T09:30:00.000Z',
      updatedAt: '2026-11-30T09:30:00.000Z'
    }
  ];

  const sampleDocs = createDefaultSetupChecklist(businessProfiles[0]).map((doc) => {
    if (['letter-of-intent', 'tna-form-01', 'tna-form-04', 'business-registration', 'lgu-permit'].includes(doc.key)) {
      return { ...doc, status: 'verified' as const, reference: 'Verified at PSTO-Romblon', updatedAt: now };
    }
    if (doc.key === 'supplier-quotes-3' || doc.key === 'projected-fs-5yr') {
      return { ...doc, status: 'submitted' as const, reference: 'Uploaded for RTEC', updatedAt: now };
    }
    return doc;
  });

  const sampleClassification = classifyMsmeConcern({
    profile: businessProfiles[0],
    assessment: assessments[0]
  });
  assessments[0].classification = sampleClassification;
  const sampleScoped = scopeMarketLeads({
    profile: businessProfiles[0],
    assessment: assessments[0],
    classification: sampleClassification
  });

  const setupApplications: SetupApplication[] = [
    {
      id: 'app-sample-1',
      ownerUid: 'user-msme-sample',
      businessName: 'Island Harvest Foods',
      industry: 'Food Processing',
      assessmentId: 'assessment-sample-1',
      requestedAmount: 120000,
      approvalTier: 'Regional Director',
      officeLevel: 'Regional Office',
      setupPhase: 1,
      stage: 'rtec',
      programTrack: 'SETUP 4.0 iFund',
      classification: sampleClassification,
      canvassingShortlist: sampleScoped.equipmentShortlist.slice(0, 2),
      documents: sampleDocs,
      hardCopySubmitted: false,
      rtec: createEmptyRtecScorecard(),
      graceMonths: 12,
      refundMonths: 36,
      stageHistory: [
        {
          stage: 'intake',
          actorUid: 'user-msme-sample',
          actorName: 'Lito Mendoza',
          note: 'Submitted Letter of Intent and TNA Form 01 for dryer and vacuum packaging upgrade.',
          at: '2026-11-30T09:20:00.000Z'
        },
        {
          stage: 'tna',
          actorUid: 'user-dost',
          actorName: 'Jose Reyes',
          note: 'On-site TNA Form 4 completed in Odiongan; recommended 220V cabinet dryer + sealer.',
          at: '2026-11-30T10:15:00.000Z'
        },
        {
          stage: 'rtec',
          actorUid: 'user-dost',
          actorName: 'Jose Reyes',
          note: 'Queued for RTEC pre-screening; verify 3-year historical FS and waste disposal plan.',
          at: '2026-11-30T11:00:00.000Z'
        }
      ],
      createdAt: '2026-11-30T09:20:00.000Z',
      updatedAt: '2026-11-30T11:00:00.000Z'
    }
  ];

  const directory: DirectoryEntry[] = [
    {
      id: 'dir-1',
      type: 'expert',
      name: 'Dr. Elena Cruz',
      organization: 'MinSU Food Processing Lab',
      province: 'Oriental Mindoro',
      officeLevel: 'SUC / Partner',
      department: 'Food Technology & Shelf-Life',
      expertise: ['Food drying', 'Shelf-life validation', 'cGMP sanitation'],
      location: 'Calapan / Oriental Mindoro',
      contact: 'foodlab@minsu.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-2',
      type: 'institution',
      name: 'DOST-MIMAROPA Regional Standards and Testing Laboratory (RSTL)',
      organization: 'DOST-MIMAROPA',
      province: 'MIMAROPA Regional',
      officeLevel: 'Regional',
      department: 'RSTL / OneLab Testing',
      expertise: ['pH & moisture testing', 'Microbiological testing', 'Shelf-life & nutrition facts', 'OneLab referral'],
      location: 'Regional Referral (All MIMAROPA Provinces)',
      contact: 'rstl.mimaropa@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-3',
      type: 'program',
      name: 'Small Enterprise Technology Upgrading Program (SETUP 4.0)',
      organization: 'DOST PSTO-Romblon',
      province: 'Romblon',
      officeLevel: 'PSTO',
      department: 'SETUP Unit',
      expertise: ['iFund up to ₱5M', '0% interest · 3–5 yr refund', 'Equipment & automation', 'Unlimited phases'],
      location: 'Odiongan, Romblon',
      contact: 'setup.romblon@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-4',
      type: 'expert',
      name: 'Engr. Ramon Villanueva',
      organization: 'DOST PSTO-Palawan Industrial Tech Support',
      province: 'Palawan',
      officeLevel: 'PSTO',
      department: 'Metals, Fabrication & Energy',
      expertise: ['Cabinet dryers', 'Laser & CNC fabrication', 'Single-phase power sizing', 'Process layout'],
      location: 'Puerto Princesa, Palawan (Cross-Province Referral)',
      contact: 'engr.villanueva@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-5',
      type: 'program',
      name: 'Manufacturing Productivity Extension Program (MPEX)',
      organization: 'DOST-MIMAROPA Consultancy',
      province: 'Oriental Mindoro',
      officeLevel: 'Regional',
      department: 'Consultancy & Productivity',
      expertise: ['Plant layout audit', 'Bottleneck diagnostics', 'Productivity extension'],
      location: 'Calapan, Oriental Mindoro / Regional',
      contact: 'mpex.mimaropa@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-6',
      type: 'program',
      name: 'Consultancy for Agricultural Productivity Enhancement (CAPE)',
      organization: 'DOST-MIMAROPA Agri-Aqua Support',
      province: 'Occidental Mindoro',
      officeLevel: 'Regional',
      department: 'Agri-Aqua Consultancy',
      expertise: ['Farm & aquaculture management', 'Post-harvest process', 'Yield optimization'],
      location: 'Mamburao / MIMAROPA Regional',
      contact: 'cape.mimaropa@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-7',
      type: 'program',
      name: 'Packaging and Labeling Assistance (DOST-ITDI / MIMAROPA)',
      organization: 'DOST-ITDI & PSTO-Romblon',
      province: 'MIMAROPA Regional',
      officeLevel: 'National',
      department: 'Packaging Technology Division',
      expertise: ['Moisture-barrier pouches', 'Shelf-life packaging', 'FDA-compliant labels'],
      location: 'Odiongan / Taguig Referral',
      contact: 'packaging.mimaropa@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-8',
      type: 'program',
      name: 'iFWD PH (Innovations for Filipinos Working Distantly)',
      organization: 'DOST-MIMAROPA',
      province: 'Marinduque',
      officeLevel: 'Regional',
      department: 'OFW Technopreneurship',
      expertise: ['Returning OFW tech ventures', 'Ideation & training', 'Startup innovation fund'],
      location: 'Boac / MIMAROPA Regional',
      contact: 'ifwd.mimaropa@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-9',
      type: 'program',
      name: 'Community Empowerment through Science and Technology (CEST)',
      organization: 'DOST-MIMAROPA PSTO-Romblon',
      province: 'Romblon',
      officeLevel: 'PSTO',
      department: 'Community & GIDA Livelihood',
      expertise: ['Community livelihoods', 'GIDA & coastal enterprises', 'Pre-commercial S&T'],
      location: 'Romblon Province',
      contact: 'cest.romblon@dost.example.test',
      verified: true,
      createdAt: now
    }
  ];

  const knowledgeBase: KnowledgeDoc[] = [
    {
      id: 'kb-1',
      title: 'DOST SETUP 4.0 Eligibility Criteria, Priority Sectors & MIMAROPA Impact',
      source: 'DOST SETUP 4.0 & DOST-MIMAROPA Guidelines, 2026',
      content:
        'Small Enterprise Technology Upgrading Program (SETUP / SETUP 4.0) is DOST’s flagship program offering seed funding or zero-interest technology acquisition assistance, equipment upgrading, and technical support. In MIMAROPA, SETUP has supported over 1,200 MSMEs with more than ₱91 million in technology assistance, including beneficiaries in Oriental Mindoro.\n\nTo qualify for SETUP 4.0 financial assistance (iFund), an enterprise must be Philippines-based, 100% wholly owned by Filipino citizens, commercially operating for at least three (3) years, registered with DTI, SEC, or CDA, and hold a valid LGU business permit. Priority sectors include Food Processing, Agriculture & Marine Resources, Gifts/Decors/Handicrafts, Furniture, Metals & Engineering, Health Products, and ICT. Startups under 3 years or non-equipment needs may be routed to MPEX, CAPE, RSTL/OneLab, ITDI Packaging, DOST-TAPI IP Assistance, oneStore.ph, or CEST.',
      createdAt: now
    },
    {
      id: 'kb-2',
      title: 'TNA Forms (Form 01, Attachment A, Form 4) & Citizen’s Charter Workflow',
      source: 'DOST PSTO Citizen’s Charter Reference, 2026',
      content:
        'The Technology Needs Assessment (TNA) begins when an MSME submits a Letter of Request/Intent, accomplished TNA Form 01, Attachment A (Enterprise Profile), and TNA Form 4 (Scope of Assessment) to the Provincial Science and Technology Office (PSTO). Initial PSTO review takes ~1 working day and on-site TNA audit + terminal report generation takes ~3 to 5 working days.\n\nOnly after TNA validates equipment gaps does the MSME assemble the full 5-aspect proposal (Technical, Marketing, Management, Financial, Waste Disposal), 3-year historical FS, 5-year projected FS, and 3 competitive supplier quotations.',
      createdAt: now
    },
    {
      id: 'kb-3',
      title: 'RTEC 3-Pillar Evaluation & Multi-Stage Approval Governance',
      source: 'DOST Regional Technical Evaluation Committee (RTEC) Guide, 2026',
      content:
        'The Regional Technical Evaluation Committee (RTEC)—composed of Technology/Engineering, Finance/Banking, and Marketing specialists—scores every proposal across three pillars: (1) Technical viability (equipment suitability, 220V/3-phase power, space, 3 supplier quotes, waste disposal plan), (2) Financial viability (3-year historical FS, 5-year projections, repayment capacity, counterpart equity), and (3) Market & Supply viability (demand, raw material continuity, packaging/FDA-LTO compliance).\n\nSigned RTEC endorsements move to the DOST Regional Director (standard regional cap) or SETUP NPMO / Undersecretary for Regional Operations for higher funding tiers, followed by notarized MOA execution.',
      createdAt: now
    },
    {
      id: 'kb-4',
      title: 'SETUP iFund Refund Terms, PDCs, Counterpart Equity & Default Mitigation',
      source: 'DOST SETUP Financial & Audit Risk Guidelines, 2026',
      content:
        'SETUP iFund provides up to ₱5,000,000 for equipment acquisition, packaging/labeling, and testing at 0% interest (not a grant—it is a refundable technology transfer seed fund). Beneficiaries receive a standard 1-year (12-month) grace period followed by a 3- to 5-year refund schedule guaranteed by Post-Dated Checks (PDCs).\n\nTo prevent repayment defaults flagged by COA audits, MSMEs must maintain MSME counterpart equity covering installation, raw materials/working capital, permits, and mandatory equipment insurance, and undergo ongoing post-release monitoring.',
      createdAt: now
    },
    {
      id: 'kb-5',
      title: 'Food Drying, RSTL Moisture Testing & Packaging Assistance in MIMAROPA',
      source: 'DOST-MIMAROPA RSTL & MinSU Food Lab Guide, 2026',
      content:
        'Open sun drying in humid or rainy coastal areas causes uneven moisture and spoilage. Enclosed mechanical cabinet dryers control temperature (commonly 55°C–65°C for fruit slices) and airflow so batches reach safe moisture targets reliably.\n\nMSMEs preparing retail food products can coordinate with DOST-MIMAROPA Regional Standards and Testing Laboratory (RSTL) / OneLab for pH, moisture, microbial, shelf-life, and nutrition testing alongside DOST-ITDI packaging and labeling design assistance.',
      createdAt: now
    },
    {
      id: 'kb-6',
      title: 'RSTL Lab Testing (pH, Shelf-Life), DOST POS, Trainings & Redirection Pathways (IP/Research)',
      source: 'DOST-MIMAROPA Technical Services & Referral Guide, 2026',
      content:
        'MSMEs and young agri-entrepreneurs (including YFC awardees) needing certified pH level, moisture, or shelf-life testing can submit samples through PSTO to DOST-MIMAROPA RSTL / OneLab; standard lab fees apply per parameter unless subsidized by PSTO outreach programs.\n\nDOST also supports low-cost digital tools (such as MSME POS systems and bookkeeping), free cGMP/technical trainings, unlimited SETUP renewal phases (3-year or 5-year 0% interest terms for good payers), and directs IP/patenting inquiries to DOST-TAPI and academic R&D inquiries to DOST regional R&D councils.',
      createdAt: now
    },
    {
      id: 'kb-7',
      title: 'DOST oneStore.ph E-Commerce & MIMAROPA Innovation and Digitalization Initiatives',
      source: 'DOST-MIMAROPA & oneStore.ph Program Brief, 2026',
      content:
        'oneStore.ph is a DOST-developed e-commerce and marketing platform that helps MSMEs—including SETUP cooperators and regional products—reach wider national and institutional markets through online hubs, kiosks, and partner channels.\n\nAlongside SETUP equipment upgrading, DOST-MIMAROPA runs Innovation & Digitalization Initiatives that build enterprise innovation readiness, business process digitalization, and technology commercialization—including inventory and production management systems developed with state universities and colleges (SUCs) in MIMAROPA.',
      createdAt: now
    }
  ];

  const supplierRatings: Record<string, VerifiedSupplierRating> = {
    'binzap-fdt-10': {
      leadId: 'binzap-fdt-10',
      rating: 4,
      verifiedBy: 'Dr. Elena Cruz',
      roleLabel: 'MinSU Food Processing Lab (Demo Engineer Verification)',
      note: '1 kW / 220V rating is friendly to standard provincial lines; confirm actual mango wet-load yield and MIMAROPA freight before purchase.',
      verifiedAt: '2026-12-01T08:00:00.000Z'
    },
    'dost-mimaropa-rstl': {
      leadId: 'dost-mimaropa-rstl',
      rating: 5,
      verifiedBy: 'Jose Reyes',
      roleLabel: 'DOST PSTO-Romblon',
      note: 'Official regional testing laboratory for pH, moisture, and microbiological shelf-life verification via OneLab.',
      verifiedAt: '2026-12-01T08:00:00.000Z'
    }
  };

  const programCalls: AssistanceProgramCall[] = [
    {
      id: 'call-setup-2027-q1',
      title: 'DOST-MIMAROPA SETUP 4.0 Q1 Batch Window',
      programTrack: 'SETUP 4.0 iFund',
      targetSectors: [
        'Food processing',
        'Wood products and furniture',
        'Gifts and crafts',
        'Fabricated metals and machinery',
        'Fisheries and aquaculture'
      ],
      targetDomains: ['Processing and preservation', 'Packaging and labeling', 'Woodworking', 'Metals and fabrication'],
      minYearsOperating: 3,
      deadline: '2027-02-28',
      summary:
        'Open intake for priority-sector MSMEs (≥ 3 years operating) seeking 0% interest equipment upgrading and TNA validation.',
      publishedBy: 'Jose Reyes (PSTO-Romblon)',
      publishedAt: '2026-12-01T08:00:00.000Z'
    },
    {
      id: 'call-rstl-packaging-2027',
      title: 'MIMAROPA Food Safety, RSTL Testing & Packaging Assistance',
      programTrack: 'RSTL / OneLab & DOST-ITDI Packaging',
      targetSectors: ['Food processing', 'Beverage manufacturing', 'Health and pharmaceuticals'],
      targetDomains: ['Lab testing and quality', 'Packaging and labeling', 'Processing and preservation'],
      minYearsOperating: 0,
      deadline: '2027-03-31',
      summary:
        'Open for starter and established food processors needing moisture/pH/microbial lab tests and moisture-barrier packaging guidance.',
      publishedBy: 'DOST-MIMAROPA Regional Office',
      publishedAt: '2026-12-01T08:00:00.000Z'
    }
  ];

  const notifications: MsmeNotification[] = [
    {
      id: 'notif-sample-1',
      ownerUid: 'user-msme-sample',
      kind: 'program-match',
      title: 'Matched program: DOST-MIMAROPA SETUP 4.0 Q1 Batch Window',
      message:
        'Your Food processing profile (4 yrs operating · Processing and preservation) matches the open SETUP 4.0 Q1 Batch Window (deadline 2027-02-28).',
      programTrack: 'SETUP 4.0 iFund',
      actionRoute: '/msme/setup-application',
      actionLabel: 'Review SETUP application',
      read: false,
      createdAt: '2026-12-01T08:05:00.000Z'
    },
    {
      id: 'notif-sample-2',
      ownerUid: 'user-msme-sample',
      kind: 'program-match',
      title: 'Matched program: MIMAROPA Food Safety, RSTL Testing & Packaging Assistance',
      message:
        'Recommended for dried mango moisture/shelf-life verification alongside your cabinet dryer and vacuum packaging upgrade.',
      programTrack: 'RSTL / OneLab & DOST-ITDI Packaging',
      actionRoute: '/msme/technology-matching',
      actionLabel: 'View lab & market scope',
      read: false,
      createdAt: '2026-12-01T08:06:00.000Z'
    }
  ];

  return {
    version: 1,
    users,
    businessProfiles,
    assessments,
    technologyRecommendations,
    expertCases,
    setupApplications,
    directory,
    knowledgeBase,
    supplierRatings,
    programCalls,
    notifications
  };
}
