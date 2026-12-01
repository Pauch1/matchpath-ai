import { applicationTrack } from '../src/services/dostWorkflow.ts';
import type { DirectoryEntry, InterventionType, ReferralPathway, ServiceTrack, SetupApplication } from '../src/types/workspace';

const pathwayCapabilities: Record<ReferralPathway, RegExp> = {
  'Technology upgrading': /\b(setup|ifund|technology upgrading)\b/i,
  Training: /\b(training|skills development)\b/i,
  'Technical consultation': /\b(mpex|consultancy|technical consultation|technical assistance)\b/i,
  'Laboratory testing': /\b(rstl|onelab|laboratory testing|microbiological testing)\b/i,
  'IP assistance': /\b(tapi|iprap|intellectual property|itso|ip assistance|patent)\b/i,
  Packaging: /\b(packaging|labeling|labelling)\b/i,
  'oneStore.ph': /\bonestore\b/i
};

const tracks: Record<Exclude<ServiceTrack, 'setup-ifund'>, ReferralPathway> = {
  'patent-ip': 'IP assistance',
  'lab-testing': 'Laboratory testing',
  training: 'Training',
  packaging: 'Packaging',
  consultancy: 'Technical consultation',
  'onestore-digital': 'oneStore.ph'
};

const interventions: Record<InterventionType, ReferralPathway> = {
  'Equipment or process upgrade': 'Technology upgrading',
  'Skills or productivity support': 'Training',
  'Laboratory testing': 'Laboratory testing',
  'Packaging support': 'Packaging',
  'Specialist assessment': 'Technical consultation'
};

export const referralPathways = Object.keys(pathwayCapabilities) as ReferralPathway[];

export function isReferralPathway(value: unknown): value is ReferralPathway {
  return typeof value === 'string' && Object.hasOwn(pathwayCapabilities, value);
}

export function getReferralRecommendation(app: SetupApplication, preferModel = true): { pathway?: ReferralPathway; reason?: string } {
  const track = applicationTrack(app);
  const classification = app.classification;
  const inferred = classification && classification.status !== 'needs-classification'
    ? interventions[classification.interventionType]
    : undefined;
  if (track !== 'setup-ifund') {
    const pathway = tracks[track];
    return {
      pathway,
      reason: preferModel && app.aiScreening?.referralPathway === pathway
        ? app.aiScreening.referralReason
        : 'This case was submitted for ' + pathway.toLowerCase() + '.'
    };
  }
  const fallback = inferred;
  const modelPathway = preferModel && classification?.status !== 'staff-overridden'
    ? app.aiScreening?.referralPathway
    : undefined;
  return {
    pathway: modelPathway === null ? undefined : modelPathway ?? fallback,
    reason: modelPathway ? app.aiScreening?.referralReason : classification?.referralReason
  };
}

export function matchingDostAgencies(directory: DirectoryEntry[], pathway: ReferralPathway, province?: string): DirectoryEntry[] {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const area = normalize(province ?? '').replace(/^city of /, '').replace(/ city$/, '');
  return directory.filter((entry) => {
    const affiliation = [entry.name, entry.organization, entry.department].filter(Boolean).join(' ');
    const coverage = normalize([entry.province, entry.location].filter(Boolean).join(' '));
    const local = area && (' ' + coverage + ' ').includes(' ' + area + ' ');
    const national = entry.officeLevel === 'National' || /\b(nationwide|all regions)\b/.test(coverage);
    return entry.verified && /\bdost\b/i.test(affiliation) &&
      pathwayCapabilities[pathway].test([affiliation, ...entry.expertise].join(' ')) &&
      (local || national);
  });
}
