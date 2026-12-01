import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import type { AccountStatus, UserProfile, UserRole } from '../src/types/auth';
import type {
  AssessmentRecord,
  BusinessProfile,
  DirectoryEntry,
  ExpertCase,
  KnowledgeDoc,
  TechnologyRecommendation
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
  directory: DirectoryEntry[];
  knowledgeBase: KnowledgeDoc[];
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

  const directory: DirectoryEntry[] = [
    {
      id: 'dir-1',
      type: 'expert',
      name: 'Dr. Elena Cruz',
      organization: 'MinSU Food Processing Lab',
      expertise: ['Food drying', 'Shelf-life validation', 'cGMP sanitation'],
      location: 'Calapan / MIMAROPA',
      contact: 'foodlab@minsu.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-2',
      type: 'institution',
      name: 'DOST-MIMAROPA Regional Standards and Testing Laboratory (RSTL)',
      organization: 'DOST-MIMAROPA',
      expertise: ['Moisture testing', 'Microbiological testing', 'Nutrition facts'],
      location: 'Romblon / Regional Referral',
      contact: 'psto-romblon@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-3',
      type: 'program',
      name: 'Small Enterprise Technology Upgrading Program (SETUP)',
      organization: 'DOST PSTO-Romblon',
      expertise: ['Equipment acquisition', 'Packaging & labeling', 'Technical consultancy'],
      location: 'Odiongan, Romblon',
      contact: 'setup.romblon@dost.example.test',
      verified: true,
      createdAt: now
    },
    {
      id: 'dir-4',
      type: 'expert',
      name: 'Engr. Ramon Villanueva',
      organization: 'DOST Industrial Technology Support',
      expertise: ['Cabinet dryers', 'Single-phase power sizing', 'Process layout'],
      location: 'MIMAROPA',
      contact: 'engr.villanueva@dost.example.test',
      verified: true,
      createdAt: now
    }
  ];

  const knowledgeBase: KnowledgeDoc[] = [
    {
      id: 'kb-1',
      title: 'DOST SETUP Equipment & Upgrading Guidelines (Sample Pilot Reference)',
      source: 'DOST-MIMAROPA PSTO-Romblon Pilot Reference, 2026',
      content:
        'DOST SETUP assists registered Filipino MSMEs in upgrading production equipment, packaging, and quality assurance. Enterprises typically submit a technology needs assessment (TNA), business registration, financial records, and site readiness verification before equipment acquisition is endorsed.\n\nEquipment recommendations must match actual batch throughput, electrical supply, and workspace sanitation before financing or procurement moves forward.',
      createdAt: now
    },
    {
      id: 'kb-2',
      title: 'Food Drying & Moisture Control Guide for Fruit Processors (Sample Pilot Reference)',
      source: 'MinSU Food Processing Pilot Guide, 2026',
      content:
        'Open sun drying in humid or rainy coastal areas leads to uneven moisture, longer cycle times, and higher spoilage risk. Enclosed mechanical cabinet dryers control airflow and temperature (commonly 55°C–65°C for fruit slices) so batches reach safe moisture targets reliably.\n\nBefore selecting a cabinet dryer, measure your busiest daily batch weight in kilograms, confirm whether standard single-phase 220V or dedicated electrical supply is installed, and verify exhaust ventilation and raised flood-safe placement.',
      createdAt: now
    },
    {
      id: 'kb-3',
      title: 'Food Packaging, Shelf-Life Testing & Lab Services in MIMAROPA (Sample Pilot Reference)',
      source: 'DOST-MIMAROPA RSTL Pilot Summary, 2026',
      content:
        'After drying, moisture-barrier food-grade pouches paired with vacuum or commercial impulse sealing prevent moisture reabsorption during humid storage.\n\nMSMEs preparing retail food products can consult DOST PSTO-Romblon and the Regional Standards and Testing Laboratory (RSTL) for moisture analysis, microbial testing, nutrition labeling, and packaging design assistance.',
      createdAt: now
    }
  ];

  return {
    version: 1,
    users,
    businessProfiles,
    assessments,
    technologyRecommendations,
    expertCases,
    directory,
    knowledgeBase
  };
}
