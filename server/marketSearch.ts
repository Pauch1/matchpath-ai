import {
  buildMarketResearchBrief,
  classifyMsmeConcern,
  estimateBusinessImpact,
  matchHistoricalCases,
  scopeMarketLeads,
  VERIFIED_SOURCING_LEADS
} from '../src/services/marketScoping.ts';
import type {
  AssessmentRecord,
  BusinessProfile,
  MarketScopeFilters,
  MarketScopeResult,
  SourcingLead,
  TechnicalClassification,
  VerifiedSupplierRating
} from '../src/types/workspace';

type Fetch = typeof globalThis.fetch;

const KNOWN_PROVINCES = [
  'Romblon',
  'Oriental Mindoro',
  'Occidental Mindoro',
  'Marinduque',
  'Palawan',
  'MIMAROPA'
];

export type PublicSearchQuery = {
  category: string;
  province: string;
  specs: string;
};

/**
 * Constructs a strictly non-identifying public search query containing ONLY
 * equipment category, province, and technical specifications (never owner name,
 * business name, email, phone, or street address).
 */
export function buildPublicSearchQuery(input: {
  classification: TechnicalClassification;
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
}): PublicSearchQuery {
  const { classification, profile, assessment } = input;
  const g = assessment?.answers?.guided;
  const rawAddress = `${profile?.address ?? ''}`;
  const province =
    KNOWN_PROVINCES.find((p) => rawAddress.toLowerCase().includes(p.toLowerCase())) ?? 'MIMAROPA';

  const domain = classification.primaryDomain;
  const rawContext = `${g?.equipment ?? ''} ${g?.bottleneck ?? ''} ${g?.product ?? ''}`.toLowerCase();
  let category = domain === 'Needs classification' ? 'MSME processing equipment' : domain;
  if (/(dry|dryer|dehydrat|pinatuyo|pagpapatuyo|pagkatuyo|bilad)/i.test(rawContext)) category = 'mechanical cabinet food dryer';
  else if (/(vacuum|sealer|pouch|babalot|pagbabalot|selyo)/i.test(rawContext)) category = 'commercial vacuum packaging sealer';
  else if (/(edge band|modular kitchen|cabinet|kabinet|muwebles|kahoy)/i.test(rawContext)) category = 'modular furniture edge banding machine';
  else if (/(co2|signage|acrylic|karatula)/i.test(rawContext)) category = 'CO2 laser signage cutter engraver';
  else if (/(fiber laser|metal mark|ukit sa bakal)/i.test(rawContext)) category = 'fiber laser metal marking machine';
  else if (/(pos\b|point of sale|cashier|kaha|resibo)/i.test(rawContext)) category = 'MSME POS hardware package';

  const specParts: string[] = [];
  if (g?.availablePower) specParts.push(g.availablePower.replace(/[^a-zA-Z0-9\s/-]/g, '').slice(0, 40));
  if (g?.capacity?.amount && g?.capacity?.unit) {
    specParts.push(`${g.capacity.amount} ${g.capacity.unit}/${g.capacity.period || 'batch'}`);
  }
  const specs = specParts.filter(Boolean).join('; ') || 'standard 220V commercial grade';

  return { category, province, specs };
}

function normalizeLiveLead(raw: unknown, fallbackCategory: string, checkedAt: string, index: number): SourcingLead | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const supplier = typeof obj.supplier === 'string' ? obj.supplier.trim().slice(0, 100) : '';
  const model = typeof obj.model === 'string' ? obj.model.trim().slice(0, 100) : '';
  const url = typeof obj.url === 'string' && /^https?:\/\//i.test(obj.url.trim()) ? obj.url.trim() : '';
  if (!supplier || !url) return null;

  const minPrice = typeof obj.priceMin === 'number' && Number.isFinite(obj.priceMin) ? obj.priceMin : null;
  const maxPrice = typeof obj.priceMax === 'number' && Number.isFinite(obj.priceMax) ? obj.priceMax : minPrice;
  const delivery =
    typeof obj.delivery === 'string' && obj.delivery.trim()
      ? obj.delivery.trim().slice(0, 220)
      : 'Confirm provincial freight, delivery charges, and commissioning in writing.';
  const warranty =
    typeof obj.warrantyAndSupport === 'string' && obj.warrantyAndSupport.trim()
      ? obj.warrantyAndSupport.trim().slice(0, 220)
      : 'Confirm written warranty duration and island field service in writing.';

  return {
    id: `live-${index + 1}-${supplier.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    kind: obj.kind === 'service' ? 'service' : 'equipment',
    supplier,
    model: model || fallbackCategory,
    category: typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim().slice(0, 80) : fallbackCategory,
    domains: ['Processing and preservation'],
    keywords: fallbackCategory.toLowerCase().split(/\s+/).filter(Boolean),
    base: typeof obj.base === 'string' && obj.base.trim() ? obj.base.trim().slice(0, 80) : 'Philippines (confirm origin)',
    pricePhp: {
      min: minPrice,
      max: maxPrice,
      basis: minPrice !== null ? 'published_live_listing' : 'quote_required'
    },
    specs:
      typeof obj.specs === 'string' && obj.specs.trim()
        ? obj.specs.trim().slice(0, 240)
        : 'Confirm technical specifications and electrical load directly with supplier.',
    delivery,
    warrantyAndSupport: warranty,
    documentedProvincialCoverage: /(nationwide|provincial|cargo|mimaropa)/i.test(delivery),
    publishedWarranty: /(year|month|warranty)/i.test(warranty) && !/unpublished|unconfirmed/i.test(warranty),
    sources: [url],
    checkedAt,
    sourceMode: 'live-search'
  };
}

function extractExplicitPhpPrice(text: string): { min: number | null; max: number | null } {
  const matches = [...text.matchAll(/(?:₱|PHP|Php|PhP)\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,7})/g)]
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n) && n >= 2_000 && n <= 15_000_000);
  if (!matches.length) return { min: null, max: null };
  return { min: Math.min(...matches), max: Math.max(...matches) };
}

function normalizeSearchHit(
  hit: { title?: unknown; url?: unknown; snippet?: unknown },
  fallbackCategory: string,
  domain: TechnicalClassification['primaryDomain'],
  checkedAt: string,
  index: number
): SourcingLead | null {
  const url = typeof hit.url === 'string' && /^https?:\/\//i.test(hit.url.trim()) ? hit.url.trim() : '';
  const title = typeof hit.title === 'string' ? hit.title.trim().slice(0, 120) : '';
  const snippet = typeof hit.snippet === 'string' ? hit.snippet.replace(/\s+/g, ' ').trim().slice(0, 260) : '';
  if (!url || !title) return null;

  let hostLabel: string;
  try {
    hostLabel = new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }

  const price = extractExplicitPhpPrice(`${title} ${snippet}`);
  const combined = `${title} ${snippet}`.toLowerCase();
  const hasCoverage = /(nationwide|philippines|provincial|cargo|shipping|delivery|mimaropa|manila)/i.test(combined);
  const hasWarranty = /(warranty|after-sales|after sales|technician|service center|parts)/i.test(combined);

  return {
    id: `live-web-${index + 1}-${hostLabel.replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    kind: 'equipment',
    supplier: `${hostLabel} (Live web listing)`,
    model: title,
    category: fallbackCategory,
    domains: domain === 'Needs classification' ? ['Processing and preservation'] : [domain],
    keywords: `${fallbackCategory} ${title}`.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
    base: /cebu/i.test(combined)
      ? 'Cebu, PH (confirm origin)'
      : /davao/i.test(combined)
        ? 'Davao, PH (confirm origin)'
        : /manila|quezon city|makati|pasig|cavite|laguna|bulacan/i.test(combined)
          ? 'Metro Manila / Luzon (confirm origin)'
          : 'Philippines (confirm supplier location)',
    pricePhp: {
      min: price.min,
      max: price.max,
      basis: price.min !== null ? 'published_live_listing' : 'quote_required'
    },
    specs: snippet || 'Review product page and request full technical specification sheet and electrical load.',
    delivery: hasCoverage
      ? 'Supplier listing mentions delivery/shipping. Confirm MIMAROPA island freight, crating, and commissioning in writing.'
      : 'Confirm provincial freight, delivery charges, and commissioning to your province in writing.',
    warrantyAndSupport: hasWarranty
      ? 'Listing mentions warranty or after-sales service. Confirm written coverage duration and island repair turnaround.'
      : 'Warranty duration, spare parts, and island field service unconfirmed — request written terms.',
    documentedProvincialCoverage: hasCoverage,
    publishedWarranty: hasWarranty,
    sources: [url],
    checkedAt,
    sourceMode: 'live-search'
  };
}

/**
 * Runs privacy-preserving market scoping. Supports:
 *   1. Custom JSON webhook (`MATCHPATH_LIVE_SEARCH_URL` + optional `MATCHPATH_LIVE_SEARCH_KEY`),
 *   2. Tavily Web Search (`TAVILY_API_KEY`), or
 *   3. Serper Google PH Search (`SERPER_API_KEY`).
 * Queries strictly send only `{ category, province, specs }` (zero MSME PII)
 * and gracefully keep the verified 2026-12-01 starter leads when live search
 * is unconfigured or unreachable.
 */
export async function runMarketScoping(config: {
  profile?: Partial<BusinessProfile> | null;
  assessment?: Partial<AssessmentRecord> | null;
  classification?: TechnicalClassification;
  filters?: MarketScopeFilters;
  supplierRatings?: Record<string, VerifiedSupplierRating>;
  requestedAmount?: number;
  liveSearchUrl?: string;
  liveSearchKey?: string;
  tavilyApiKey?: string;
  serperApiKey?: string;
  fetcher?: Fetch;
}): Promise<MarketScopeResult> {
  const {
    profile,
    assessment,
    filters,
    supplierRatings,
    requestedAmount,
    liveSearchUrl,
    liveSearchKey,
    tavilyApiKey,
    serperApiKey,
    fetcher = globalThis.fetch
  } = config;
  const selected = assessment?.answers?.guided?.assistanceTypes;
  const equipmentRequested = !selected?.length || selected.includes('equipment');
  const classification = selected?.length ? classifyMsmeConcern({ profile, assessment }) : config.classification ?? classifyMsmeConcern({ profile, assessment });
  const baseQuery = buildPublicSearchQuery({ classification, profile, assessment });
  const sanitizedCustom = (filters?.query ?? '')
    .replace(/[^a-zA-Z0-9\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const publicQuery: PublicSearchQuery = {
    ...baseQuery,
    category: sanitizedCustom || baseQuery.category
  };
  const searchQuerySummary = `${publicQuery.category} · ${publicQuery.province} · ${publicQuery.specs}`;

  let leads: SourcingLead[] = [...VERIFIED_SOURCING_LEADS];
  let sourceMode: MarketScopeResult['sourceMode'] = 'verified-starter-leads';
  let checkedAt = '2026-12-01';
  const today = new Date().toISOString().slice(0, 10);

  if (equipmentRequested && liveSearchUrl) {
    try {
      const response = await fetcher(liveSearchUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(liveSearchKey ? { Authorization: `Bearer ${liveSearchKey}` } : {})
        },
        body: JSON.stringify(publicQuery),
        redirect: 'error',
        signal: AbortSignal.timeout(10_000)
      });
      if (response.ok) {
        const body = (await response.json()) as { leads?: unknown[] };
        if (Array.isArray(body?.leads) && body.leads.length) {
          const parsed = body.leads
            .map((item, idx) => normalizeLiveLead(item, publicQuery.category, today, idx))
            .filter((item): item is SourcingLead => Boolean(item));
          if (parsed.length) {
            leads = [...parsed, ...VERIFIED_SOURCING_LEADS];
            sourceMode = 'live-search';
            checkedAt = today;
          }
        }
      }
    } catch {
      // Gracefully keep verified starter leads when live search webhook is unreachable
    }
  } else if (equipmentRequested && tavilyApiKey) {
    try {
      const response = await fetcher('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: tavilyApiKey,
          query: `${publicQuery.category} supplier Philippines price "${publicQuery.province}" OR "Metro Manila"`,
          search_depth: 'basic',
          max_results: 5,
          include_answer: false
        }),
        signal: AbortSignal.timeout(10_000)
      });
      if (response.ok) {
        const body = (await response.json()) as {
          results?: { title?: unknown; url?: unknown; content?: unknown }[];
        };
        if (Array.isArray(body?.results) && body.results.length) {
          const parsed = body.results
            .map((item, idx) =>
              normalizeSearchHit(
                { title: item.title, url: item.url, snippet: item.content },
                publicQuery.category,
                classification.primaryDomain,
                today,
                idx
              )
            )
            .filter((item): item is SourcingLead => Boolean(item));
          if (parsed.length) {
            leads = [...parsed, ...VERIFIED_SOURCING_LEADS];
            sourceMode = 'live-search';
            checkedAt = today;
          }
        }
      }
    } catch {
      // Gracefully keep verified starter leads when Tavily is unreachable
    }
  } else if (equipmentRequested && serperApiKey) {
    try {
      const response = await fetcher('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': serperApiKey
        },
        body: JSON.stringify({
          q: `${publicQuery.category} supplier Philippines price`,
          gl: 'ph',
          num: 5
        }),
        signal: AbortSignal.timeout(10_000)
      });
      if (response.ok) {
        const body = (await response.json()) as {
          organic?: { title?: unknown; link?: unknown; snippet?: unknown }[];
        };
        if (Array.isArray(body?.organic) && body.organic.length) {
          const parsed = body.organic
            .map((item, idx) =>
              normalizeSearchHit(
                { title: item.title, url: item.link, snippet: item.snippet },
                publicQuery.category,
                classification.primaryDomain,
                today,
                idx
              )
            )
            .filter((item): item is SourcingLead => Boolean(item));
          if (parsed.length) {
            leads = [...parsed, ...VERIFIED_SOURCING_LEADS];
            sourceMode = 'live-search';
            checkedAt = today;
          }
        }
      }
    } catch {
      // Gracefully keep verified starter leads when Serper is unreachable
    }
  }

  const scoped = scopeMarketLeads({
    profile,
    assessment,
    classification,
    leads,
    filters,
    supplierRatings
  });

  const historicalCases = equipmentRequested ? matchHistoricalCases({ classification }) : [];
  const impactEstimate = equipmentRequested ? estimateBusinessImpact({
    requestedAmount: requestedAmount || assessment?.answers?.guided?.budgetPhp || 85_000,
    counterpartReady: assessment?.answers?.guided?.counterpartEquityReady,
    primaryDomain: classification.primaryDomain
  }) : undefined;

  const researchBrief = equipmentRequested ? buildMarketResearchBrief({
    profile,
    assessment,
    classification,
    equipmentShortlist: scoped.equipmentShortlist,
    publicCategory: publicQuery.category,
    publicProvince: publicQuery.province
  }) : undefined;

  return {
    classification,
    equipmentShortlist: scoped.equipmentShortlist,
    materialsShortlist: scoped.materialsShortlist,
    serviceReferrals: scoped.serviceReferrals,
    historicalCases,
    impactEstimate,
    researchBrief,
    sourceMode,
    checkedAt,
    totalEvaluated: scoped.totalEvaluated,
    searchQuerySummary
  };
}
