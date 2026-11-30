export type AssessmentFollowUp = {
  id: string;
  question: string;
  reason: string;
};

const questionsByIndustry: Record<string, AssessmentFollowUp[]> = {
  'food processing': [
    {
      id: 'food-quality-target',
      question: 'What must be consistent from batch to batch, such as dryness, weight, color, or shelf life?',
      reason: 'Defines what the owner needs a process improvement to achieve.',
    },
    {
      id: 'food-peak-batch',
      question: 'How large is your busiest batch, and how soon does it need to be ready?',
      reason: 'Helps compare batch capacity and processing time.',
    },
    {
      id: 'food-site-conditions',
      question: 'Does humidity, heat, or heavy rain affect any step in processing or storage? If so, which step?',
      reason: 'Identifies where controlled processing or storage may be useful.',
    },
  ],
  agriculture: [
    {
      id: 'agriculture-season',
      question: 'Which seasons have the most work, and when do rain or dry periods limit it?',
      reason: 'Helps match the timing and capacity of equipment to the growing cycle.',
    },
    {
      id: 'agriculture-water',
      question: 'What water supply is available during the busiest period, and how dependable is it?',
      reason: 'Shows whether a water-dependent option needs an alternative or a site check.',
    },
    {
      id: 'agriculture-handling',
      question: 'How long does it usually take to move your harvest from collection to storage or sale?',
      reason: 'Helps identify which handling or storage improvements could reduce losses.',
    },
  ],
  manufacturing: [
    {
      id: 'manufacturing-run-time',
      question: 'During a busy shift, how long does your main production step need to run continuously?',
      reason: 'Helps match equipment duty cycle to actual work.',
    },
    {
      id: 'manufacturing-spec',
      question: 'Which finished size, weight, or other quality requirement is hardest to meet consistently?',
      reason: 'Identifies where better process control or measurement would help.',
    },
    {
      id: 'manufacturing-site',
      question: 'Do heat, moisture, dust, or ventilation conditions affect work or equipment in the production area?',
      reason: 'Surfaces environmental requirements to verify before suggesting equipment.',
    },
  ],
  retail: [
    {
      id: 'retail-peak-sales',
      question: 'When do orders or checkouts pile up, and roughly how many arrive in a busy hour?',
      reason: 'Helps size a checkout or order-management tool for peak use.',
    },
    {
      id: 'retail-sales-channels',
      question: 'Which sales channels need to share the same product and stock information?',
      reason: 'Shows whether inventory synchronization is needed.',
    },
    {
      id: 'retail-stock-conditions',
      question: 'Do any products need expiry tracking, refrigeration, or special storage?',
      reason: 'Distinguishes ordinary stock tracking from tools that need special controls.',
    },
  ],
  'tourism and hospitality': [
    {
      id: 'tourism-demand',
      question: 'Which dates or seasons are busiest, and does weather change bookings or service delivery?',
      reason: 'Helps size technology for demand and seasonal disruption.',
    },
    {
      id: 'tourism-bookings',
      question: 'How do bookings reach you, and where do missed bookings or double bookings happen?',
      reason: 'Shows where booking tools or shared availability could help.',
    },
    {
      id: 'tourism-offline',
      question: 'Which guest services need to continue during a power or internet outage?',
      reason: 'Helps identify useful offline and backup capabilities.',
    },
  ],
  'information technology': [
    {
      id: 'it-workflow-tool',
      question: 'Which existing tool should the new technology work with, and what needs to pass between them?',
      reason: 'Identifies integration and data compatibility requirements.',
    },
    {
      id: 'it-usage-peak',
      question: 'How many staff or users need to work at once during a typical busy period?',
      reason: 'Helps compare capacity and licensing without collecting customer details.',
    },
    {
      id: 'it-reliability',
      question: 'If the main system goes offline, which task must resume first and how soon?',
      reason: 'Helps set practical reliability and recovery requirements.',
    },
  ],
  services: [
    {
      id: 'services-throughput',
      question: 'During a busy day, where do clients or jobs usually start waiting?',
      reason: 'Helps identify which part of the service could benefit from a tool or process change.',
    },
    {
      id: 'services-staff-handoff',
      question: 'How does one worker hand off a job to another, and what information commonly gets missed?',
      reason: 'Shows whether a shared schedule, status board, or checklist could help.',
    },
    {
      id: 'services-adoption',
      question: 'Who would use the new tool day to day, and how much time could they spend learning it?',
      reason: 'Helps match training and setup effort to the team.',
    },
  ],
  other: [
    {
      id: 'other-peak-load',
      question: 'What changes on a busy day or during a busy season that makes the work harder?',
      reason: 'Helps identify the peak workload and any seasonal constraints.',
    },
    {
      id: 'other-success-measure',
      question: 'How would you tell whether a change helped, for example through shorter turnaround or less waste?',
      reason: 'Defines a practical outcome for comparing options.',
    },
    {
      id: 'other-adoption',
      question: 'What would make a new tool difficult to use regularly, such as training time or maintenance?',
      reason: 'Identifies implementation constraints before a recommendation is made.',
    },
  ],
};

const questionsByChallenge: { challenge: string; followUp: AssessmentFollowUp }[] = [
  {
    challenge: 'quality',
    followUp: {
      id: 'challenge-quality-pattern',
      question: 'When does the quality issue usually start, and how do you notice it?',
      reason: 'Helps locate the stage where checking or intervention would be most useful.',
    },
  },
  {
    challenge: 'slow',
    followUp: {
      id: 'challenge-slow-delay',
      question: 'What causes the most waiting in that step, and roughly how much time does it add?',
      reason: 'Helps prioritize improvements by the delay they could remove.',
    },
  },
  {
    challenge: 'inventory',
    followUp: {
      id: 'challenge-inventory-visibility',
      question: 'When is stock hardest to track, such as during receiving, production, or sales?',
      reason: 'Helps choose where inventory tracking needs the most support.',
    },
  },
  {
    challenge: 'records',
    followUp: {
      id: 'challenge-records-duplication',
      question: 'Which information do staff have to enter more than once?',
      reason: 'Identifies repeated work that simpler record-keeping could remove.',
    },
  },
  {
    challenge: 'marketing',
    followUp: {
      id: 'challenge-marketing-channel',
      question: 'How do people usually discover your business, and where do inquiries most often go unanswered?',
      reason: 'Helps choose a customer communication tool that fits existing channels.',
    },
  },
];

export function getAssessmentQuestions(industry: string, challenges: readonly string[]): AssessmentFollowUp[] {
  const sector = industry.trim().toLowerCase().replace(/\s+/g, ' ');
  const industryQuestions = Object.hasOwn(questionsByIndustry, sector)
    ? questionsByIndustry[sector]
    : questionsByIndustry.other;
  const challengeQuestions = questionsByChallenge
    .filter(({ challenge }) => challenges.includes(challenge))
    .slice(0, 2)
    .map(({ followUp }) => followUp);

  return [...industryQuestions, ...challengeQuestions];
}
