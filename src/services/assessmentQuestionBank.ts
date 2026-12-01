export type AssessmentLang = 'en' | 'tl';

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

const questionsByIndustryTl: Record<string, AssessmentFollowUp[]> = {
  'food processing': [
    {
      id: 'food-quality-target',
      question: 'Ano ang kailangang laging pare-pareho sa bawat batch, tulad ng pagkatuyo, timbang, kulay, o tagal ng shelf life?',
      reason: 'Tumutukoy sa eksaktong kalidad na kailangang makamit ng bagong proseso o makina.',
    },
    {
      id: 'food-peak-batch',
      question: 'Gaano kalaki ang pinakamabigat ninyong batch, at gaano kabilis itong kailangang matapos?',
      reason: 'Tumutulong sa paghahambing ng kapasidad at bilis ng makina.',
    },
    {
      id: 'food-site-conditions',
      question: 'Naaapektuhan ba ng halumigmig (humidity), init, o malakas na ulan ang alinmang hakbang sa pagproseso o pag-imbak? Aling hakbang ito?',
      reason: 'Tumutukoy kung saan kailangan ng kontroladong pagproseso o imbakan.',
    },
  ],
  agriculture: [
    {
      id: 'agriculture-season',
      question: 'Aling mga buwan o panahon ang pinaka-abala, at kailan nakakaabala ang ulan o tagtuyot?',
      reason: 'Tumutulong itugma ang kapasidad ng kagamitan sa siklo ng ani.',
    },
    {
      id: 'agriculture-water',
      question: 'Anong suplay ng tubig ang meron sa pinaka-abalang panahon, at gaano ito ka-maaasahan?',
      reason: 'Nagpapakita kung kailangan ng alternatibo o site check para sa kagamitang gumagamit ng tubig.',
    },
    {
      id: 'agriculture-handling',
      question: 'Gaano katagal bago mailipat ang inyong ani mula sa pagkuha papunta sa imbakan o benta?',
      reason: 'Tumutulong matukoy kung anong pagpapahusay sa handling o imbakan ang makakabawas sa pagkasira.',
    },
  ],
  manufacturing: [
    {
      id: 'manufacturing-run-time',
      question: 'Sa abalang shift, gaano katagal kailangang tuloy-tuloy na umandar ang pangunahing makina o proseso?',
      reason: 'Tumutulong itugma ang duty cycle ng makina sa aktuwal na trabaho.',
    },
    {
      id: 'manufacturing-spec',
      question: 'Aling sukat, timbang, o pamantayan ng kalidad ang pinakamahirap panatilihing pare-pareho?',
      reason: 'Tumutukoy kung saan makakatulong ang mas maayos na kontrol o pagsukat.',
    },
    {
      id: 'manufacturing-site',
      question: 'Nakakaapekto ba ang init, halumigmig, alikabok, o bentilasyon sa trabaho o makina sa pagawaan?',
      reason: 'Nagpapakita ng mga kondisyon sa lugar na dapat tiyakin bago pumili ng kagamitan.',
    },
  ],
  retail: [
    {
      id: 'retail-peak-sales',
      question: 'Kailan dumadami ang mga order o pila sa bayaran, at humigit-kumulang ilan ang dumarating sa isang abalang oras?',
      reason: 'Tumutulong pumili ng tamang laki ng POS o order tool para sa peak hours.',
    },
    {
      id: 'retail-sales-channels',
      question: 'Aling mga tindahan o online channel ang kailangang magbahagi ng parehong listahan ng produkto at stock?',
      reason: 'Nagpapakita kung kailangan ng sabay-sabay na pag-update ng imbentaryo.',
    },
    {
      id: 'retail-stock-conditions',
      question: 'May mga produkto ba kayong kailangan ng expiry tracking, palamigan, o espesyal na imbakan?',
      reason: 'Nagpapakita kung kailangan ng espesyal na kontrol bukod sa karaniwang stock tracking.',
    },
  ],
  'tourism and hospitality': [
    {
      id: 'tourism-demand',
      question: 'Aling mga petsa o panahon ang pinaka-abala, at nakakaapekto ba ang panahon sa mga booking o serbisyo?',
      reason: 'Tumutulong itugma ang teknolohiya sa demand at pabago-bagong panahon.',
    },
    {
      id: 'tourism-bookings',
      question: 'Paano nakakarating sa inyo ang mga booking, at saan madalas nagkakamali o nagkaka-double booking?',
      reason: 'Nagpapakita kung saan makakatulong ang booking system o shared calendar.',
    },
    {
      id: 'tourism-offline',
      question: 'Aling mga serbisyo sa bisita ang kailangang magpatuloy kahit mawalan ng kuryente o internet?',
      reason: 'Tumutulong matukoy ang kailangang offline o backup na kakayahan.',
    },
  ],
  'information technology': [
    {
      id: 'it-workflow-tool',
      question: 'Aling kasalukuyang software o tool ang kailangang makipag-ugnayan sa bagong teknolohiya, at anong data ang dapat magpalitan?',
      reason: 'Tumutukoy sa pangangailangan sa integration at compatibility.',
    },
    {
      id: 'it-usage-peak',
      question: 'Ilang tauhan o user ang sabay-sabay na gumagamit sa karaniwang abalang oras?',
      reason: 'Tumutulong sa paghahambing ng kapasidad at lisensya nang hindi nangongolekta ng pribadong detalye.',
    },
    {
      id: 'it-reliability',
      question: 'Kung mag-offline ang pangunahing sistema, aling gawain ang dapat unang maibalik at gaano kabilis?',
      reason: 'Tumutulong magtakda ng praktikal na reliability at recovery setup.',
    },
  ],
  services: [
    {
      id: 'services-throughput',
      question: 'Sa abalang araw, saang bahagi ng serbisyo karaniwang naghihintay ang mga kliyente o trabaho?',
      reason: 'Tumutulong matukoy kung aling hakbang ang mapapabilis ng bagong kagamitan o sistema.',
    },
    {
      id: 'services-staff-handoff',
      question: 'Paano ipinapasa ng isang tauhan ang trabaho sa kasama niya, at anong impormasyon ang madalas makaligtaan?',
      reason: 'Nagpapakita kung makakatulong ang shared schedule, status board, o checklist.',
    },
    {
      id: 'services-adoption',
      question: 'Sino ang gagamit ng bagong kagamitan araw-araw, at gaano karaming oras ang kaya nilang ilaan sa pag-aaral nito?',
      reason: 'Tumutulong itugma ang pagsasanay at setup sa kakayahan ng team.',
    },
  ],
  other: [
    {
      id: 'other-peak-load',
      question: 'Ano ang nagbabago sa abalang araw o panahon na nagpapahirap sa inyong trabaho?',
      reason: 'Tumutulong matukoy ang peak workload at pana-panahong limitasyon.',
    },
    {
      id: 'other-success-measure',
      question: 'Paano ninyo malalaman kung nakatulong ang pagbabago, halimbawa mas mabilis na produksyon o mas kaunting nasasayang?',
      reason: 'Nagtatakda ng malinaw na sukatan sa paghahambing ng mga opsyon.',
    },
    {
      id: 'other-adoption',
      question: 'Ano ang posibleng magpahirap sa regular na paggamit ng bagong kagamitan, tulad ng training o maintenance?',
      reason: 'Tumutukoy sa mga posibleng balakid bago magbigay ng rekomendasyon.',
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

const questionsByChallengeTl: { challenge: string; followUp: AssessmentFollowUp }[] = [
  {
    challenge: 'quality',
    followUp: {
      id: 'challenge-quality-pattern',
      question: 'Kailan karaniwang nagsisimula ang problema sa kalidad, at paano ninyo ito napapansin?',
      reason: 'Tumutulong matukoy ang eksaktong hakbang na nangangailangan ng pagsusuri o pag-upgrade.',
    },
  },
  {
    challenge: 'slow',
    followUp: {
      id: 'challenge-slow-delay',
      question: 'Ano ang pinakamalaking sanhi ng pagbagal sa hakbang na iyon, at gaano katagal ang naidadagdag na oras?',
      reason: 'Tumutulong unahin ang mga solusyong may pinakamalaking bawas sa pagkaantala.',
    },
  },
  {
    challenge: 'inventory',
    followUp: {
      id: 'challenge-inventory-visibility',
      question: 'Kailan pinakamahirap bantayan ang stock—sa pagtanggap ng materyales, produksyon, o pagbebenta?',
      reason: 'Tumutulong pumili kung saang bahagi ng imbentaryo pinakakailangan ng suporta.',
    },
  },
  {
    challenge: 'records',
    followUp: {
      id: 'challenge-records-duplication',
      question: 'Aling mga impormasyon ang kailangang isulat o i-encode nang higit sa isang beses ng mga tauhan?',
      reason: 'Tumutukoy sa paulit-ulit na trabahong mapapadali ng mas maayos na record-keeping.',
    },
  },
  {
    challenge: 'marketing',
    followUp: {
      id: 'challenge-marketing-channel',
      question: 'Paano karaniwang nakikilala ang inyong negosyo, at saan madalas hindi nasasagot ang mga tanong ng mamimili?',
      reason: 'Tumutulong pumili ng tamang paraan ng komunikasyon sa mga customer.',
    },
  },
];

const questionsByAssistanceEn: Record<string, AssessmentFollowUp[]> = {
  'digital-tools': [
    { id: 'assist-digital-focus', question: 'Which task needs digital support: online selling, inventory, payments, or business records?', reason: 'Identifies the tool or service most useful to your business.' },
    { id: 'assist-digital-current', question: 'What tool do you use for that task today, and what would you like to do more easily?', reason: 'Helps assess whether you need a new tool or help with your current setup.' },
  ],
  'lab-testing': [
    {
      id: 'assist-lab-tests',
      question: 'Which laboratory tests do you need (such as moisture, pH, shelf life, microbial, or nutrition facts), and for how many product variants?',
      reason: 'Helps match the right DOST-MIMAROPA RSTL / OneLab test package and sample count.',
    },
    {
      id: 'assist-lab-purpose',
      question: 'Who requires the lab test report—for example FDA-LTO application, supermarkets, institutional buyers, or internal quality checks?',
      reason: 'Determines whether accredited RSTL/OneLab reports or specific standard methods are needed.',
    },
  ],
  packaging: [
    {
      id: 'assist-pack-current',
      question: 'What packaging material and label are you using now, and what issues happen during storage, transport, or display?',
      reason: 'Guides DOST-ITDI packaging material selection (barrier pouches, bottles, seals) and protection specs.',
    },
    {
      id: 'assist-pack-target',
      question: 'Do you need FDA-compliant label layout, nutrition facts integration, shelf-life extension, or retail/pasalubong shelf appeal?',
      reason: 'Routes your case to the right DOST Packaging & Labeling Assistance service.',
    },
  ],
  'training-food-safety': [
    {
      id: 'assist-train-topics',
      question: 'Which training or compliance area do you need most—Food Safety / cGMP, HACCP, sanitation, quality control, or operator skills?',
      reason: 'Matches you to DOST food-safety or technical training modules and regional resource speakers.',
    },
    {
      id: 'assist-train-team',
      question: 'How many owners and staff will attend, and are you preparing for an upcoming FDA-LTO or LGU sanitation inspection?',
      reason: 'Helps PSTO plan group training, on-site coaching, or pre-inspection readiness support.',
    },
  ],
  consultancy: [
    {
      id: 'assist-consult-focus',
      question: 'What operational problem should a DOST specialist inspect—such as plant layout, workflow delays, high reject rates, or farm/aquaculture yield?',
      reason: 'Routes your request to MPEX (manufacturing productivity), CAPE (agri/aqua), or a technical specialist.',
    },
    {
      id: 'assist-consult-output',
      question: 'What practical change would you like to see in the next 3 to 6 months after an on-site consultation?',
      reason: 'Sets clear targets for the consultant or DOST technical team before an on-site visit.',
    },
  ],
  'patent-ip': [
    {
      id: 'assist-ip-kind',
      question: 'What are you looking to protect—a brand name/logo (trademark), a unique device/formula/process (patent or utility model), or product appearance (industrial design)?',
      reason: 'Determines the right DOST-TAPI / IPOPHL intellectual property filing track.',
    },
    {
      id: 'assist-ip-disclosure',
      question: 'Has this invention, process, or design already been sold publicly, posted online, or presented at an event? If yes, roughly when?',
      reason: 'Public disclosure timing affects patent and utility-model filing windows with DOST-TAPI and IPOPHL.',
    },
  ],
};

const questionsByAssistanceTl: Record<string, AssessmentFollowUp[]> = {
  'digital-tools': [
    { id: 'assist-digital-focus', question: 'Saan ninyo kailangan ng digital na tulong: online na pagbebenta, imbentaryo, pagbabayad, o mga tala ng negosyo?', reason: 'Tinutukoy ang digital na gamit o serbisyong pinakamakakatulong.' },
    { id: 'assist-digital-current', question: 'Anong gamit ninyo sa gawaing iyon ngayon, at ano ang gusto ninyong mapadali?', reason: 'Nililinaw kung kailangan ng bagong tool o tulong sa kasalukuyang gamit.' },
  ],
  'lab-testing': [
    {
      id: 'assist-lab-tests',
      question: 'Anong mga laboratory test ang kailangan ninyo (hal. moisture, pH, shelf life, microbial, o nutrition facts), at ilang klase ng produkto ang ipapasuri?',
      reason: 'Tumutulong itugma ang tamang serbisyo ng DOST-MIMAROPA RSTL / OneLab at bilang ng sample.',
    },
    {
      id: 'assist-lab-purpose',
      question: 'Saan gagamitin ang resulta ng lab test—para ba sa FDA-LTO, supermarket, malalaking buyer, o sariling quality check?',
      reason: 'Nagtutukoy kung kinakailangan ng opisyal na accredited RSTL/OneLab test report.',
    },
  ],
  packaging: [
    {
      id: 'assist-pack-current',
      question: 'Anong packaging at label ang gamit ninyo ngayon, at ano ang madalas na sira o problema sa imbakan, biyahe, o display?',
      reason: 'Gabay sa pagpili ng tamang food-grade pouch, bote, o selyo mula sa DOST-ITDI Packaging.',
    },
    {
      id: 'assist-pack-target',
      question: 'Kailangan ba ninyo ng FDA-compliant label design, nutrition facts, mas matagal na shelf life, o mas maayos na disenyo para sa tindahan?',
      reason: 'Itinutugma ang inyong pangangailangan sa tamang DOST Packaging & Labeling Assistance.',
    },
  ],
  'training-food-safety': [
    {
      id: 'assist-train-topics',
      question: 'Aling pagsasanay ang pinakakailangan ninyo—Food Safety / cGMP, HACCP, kalinisan sa produksyon, quality control, o kasanayan ng tauhan?',
      reason: 'Itinutugma kayo sa tamang DOST training module at technical speaker.',
    },
    {
      id: 'assist-train-team',
      question: 'Ilang tao o tauhan ang sasali sa training, at naghahanda ba kayo para sa FDA-LTO o LGU sanitary inspection?',
      reason: 'Tumutulong sa PSTO na maghanda ng on-site coaching o group training para sa inyong negosyo.',
    },
  ],
  consultancy: [
    {
      id: 'assist-consult-focus',
      question: 'Anong problema sa operasyon ang gusto ninyong ipasuri sa eksperto—layout ng pagawaan, mabagal na proseso, maraming reject, o ani sa bukid/palaisdaan?',
      reason: 'Nagruruta ng kaso sa MPEX (manufacturing), CAPE (agrikultura/aquaculture), o DOST technical expert.',
    },
    {
      id: 'assist-consult-output',
      question: 'Anong malinaw na pagbabago ang gusto ninyong makita sa loob ng 3 hanggang 6 na buwan pagkatapos ng konsultasyon?',
      reason: 'Nagbibigay ng malinaw na layunin bago ang on-site inspection ng eksperto.',
    },
  ],
  'patent-ip': [
    {
      id: 'assist-ip-kind',
      question: 'Ano ang gusto ninyong protektahan—pangalan/logo ng negosyo (trademark), bagong kagamitan/proseso/pormula (patent o utility model), o disenyo ng produkto (industrial design)?',
      reason: 'Nagtutukoy ng tamang IP filing track sa DOST-TAPI at IPOPHL.',
    },
    {
      id: 'assist-ip-disclosure',
      question: 'Naibenta na ba sa publiko, na-post online, o naipakita sa publiko ang imbensyon o disenyong ito? Kung oo, kailan halos?',
      reason: 'Mahalaga ang petsa ng public disclosure sa patakaran ng patent at utility model filing sa DOST-TAPI.',
    },
  ],
};

export function getServiceQuestions(kind: string, lang: AssessmentLang): readonly AssessmentFollowUp[] {
  const map = lang === 'tl' ? questionsByAssistanceTl : questionsByAssistanceEn;
  return Object.hasOwn(map, kind) ? map[kind] : [];
}

export function getAssessmentQuestions(
  industry: string,
  challenges: readonly string[],
  lang: AssessmentLang = 'en',
  assistanceTypes: readonly string[] = []
): AssessmentFollowUp[] {
  const sector = industry.trim().toLowerCase().replace(/\s+/g, ' ');
  const industryMap = lang === 'tl' ? questionsByIndustryTl : questionsByIndustry;
  const challengeList = lang === 'tl' ? questionsByChallengeTl : questionsByChallenge;
  const assistanceMap = lang === 'tl' ? questionsByAssistanceTl : questionsByAssistanceEn;

  const nonEquipmentSelected = assistanceTypes.filter((t) => Object.hasOwn(assistanceMap, t));
  const needsEquipment = assistanceTypes.length === 0 || assistanceTypes.includes('equipment');

  const assistanceQuestions: AssessmentFollowUp[] = [];
  for (const kind of nonEquipmentSelected) {
    assistanceQuestions.push(...assistanceMap[kind]);
    if (assistanceQuestions.length >= 4) break;
  }

  const industryQuestions = needsEquipment
    ? (Object.hasOwn(industryMap, sector) ? industryMap[sector] : industryMap.other)
    : [];
  const challengeQuestions = challengeList
    .filter(({ challenge }) => challenges.includes(challenge))
    .slice(0, nonEquipmentSelected.length ? 1 : 2)
    .map(({ followUp }) => followUp);

  return [...assistanceQuestions.slice(0, 4), ...industryQuestions, ...challengeQuestions];
}
