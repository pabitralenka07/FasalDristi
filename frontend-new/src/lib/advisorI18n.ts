import type { Decision, Language, MandiId, Unit } from '../types/advisor';

export interface TranslationPack {
  skipToMain: string;
  appTitle: string;
  cropTag: string;
  appSubtitle: string;
  formTitle: string;
  formSubtitle: string;
  cropLabel: string;
  cropValue: string;
  cropPlaceholder: string;
  cropSuggestions: readonly string[];
  mandiLabel: string;
  mandiDatesLabel: string;
  noMandiOption: string;
  unitLabel: string;
  unitShort: Record<Unit, string>;
  unitPlural: Record<Unit, string>;
  quantityLabelByUnit: Record<Unit, string>;
  storageLabel: string;
  storageNone: string;
  storageHome: string;
  storageCold: string;
  storageHintNone: string;
  storageHintHome: string;
  storageHintCold: string;
  rentLabelByUnit: Record<Unit, string>;
  transportLabelByUnit: Record<Unit, string>;
  getAdviceBtn: string;
  validationCrop: string;
  validationQtyByUnit: Record<Unit, string>;
  validationNum: string;
  unsupportedCropTitle: string;
  unsupportedCropMessage: string;
  returnLatestBtn: string;
  pastModeNotice: string;
  loadingTitle: string;
  loadingDesc: string;
  errorTitle: string;
  retryBtn: string;
  noDataTitle: string;
  noDataDesc: string;
  offlineCached: string;
  offlineNoCache: string;
  slipHeading: string;
  slipStaleNotice: string;
  slipQuantityLabel: string;
  slipMetaTemplate: string;
  decisionWords: Record<Decision, string>;
  actionHeadlines: Record<Decision, string>;
  todayPriceLabel: string;
  pastPriceLabel: string;
  latestPriceRowLabel: string;
  perUnitByUnit: Record<Unit, string>;
  dataDateLabel: string;
  breakEvenLabel: string;
  beatCostLabel: string;
  breakEvenShort: string;
  beatCostShort: string;
  comparisonHeading: string;
  sellNowLabel: string;
  holdLowDaysLabel: string;
  holdLowLabel: string;
  diffMoreHold: string;
  diffMoreSell: string;
  diffSame: string;
  diffNoStorage: string;
  priceRangeHeadingByUnit: Record<Unit, string>;
  latestMarkerLegend: string;
  horizonDays: string;
  lowCol: string;
  midCol: string;
  highCol: string;
  disclaimerText: string;
  assumptionsHeading: string;
  assumptionNotConfirmed: string;
  assumptionsLabels: {
    spoilage7d: string;
    spoilage14d: string;
    rentWeek: string;
    transport: string;
    holdThreshold: string;
    sellThreshold: string;
  };
  notConnectedYet: string;
  pastPricesTitle: string;
  axisUnitNoteByUnit: Record<Unit, string>;
  range1m: string;
  range3m: string;
  range1y: string;
  sameTimeLastYear: string;
  statHigh: string;
  statLow: string;
  statAvg: string;
  tapPointPrompt: string;
  tapPointMissing: string;
  tapPointPast: string;
  tapPointRange: string;
  tapPointActual: string;
  tapPointLastYear: string;
  summaryHigher: string;
  summaryLower: string;
  summarySame: string;
  summaryNoRecent: string;
  todayMarker: string;
  legendPast: string;
  legendRange: string;
  legendLastYear: string;
  legendActual: string;
  legendGaps: string;
  messageHeading: string;
  bubbleMeta: string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneHint: string;
  consentLabel: string;
  sendBtn: string;
  sendSending: string;
  sendSuccessWord: string;
  sendErrorWord: string;
  sendSuccessText: string;
  sendErrNoConsent: string;
  sendErrNotAllowed: string;
  sendErrInvalidInput: string;
  sendErrNotConfigured: string;
  sendErrCouldNotSend: string;
  sendErrNoNetwork: string;
  sendDemoStatus: string;
  sendValidationPhone: string;
  sendValidationConsent: string;
  timeTravelTitle: string;
  timeTravelDesc: string;
  pastDateLabel: string;
  pastPickerMissingDates: string;
  testPastDateBtn: string;
  revealActualBtn: string;
  revealLoading: string;
  revealNeedPastAdvice: string;
  actualOutcomeHeading: string;
  actualAsOfLatestLabel: string;
  actualDayLabel: string;
  actualRecordedPriceLabel: string;
  actualNoPriceRecorded: string;
  actualRangeLabel: string;
  actualInsideRange: string;
  actualOutsideRange: string;
  actualRangeUnavailable: string;
  sampleExampleNote: string;
  outcomeSummary: string;
  outcomeUnavailable: string;
  footerNote: string;
  langNames: Record<Language, string>;
  mandiNames: Record<MandiId, string>;
}

export const STRINGS: Record<Language, TranslationPack> = {
  en: {
    skipToMain: 'Skip to advice form',
    appTitle: 'Fasal Drishti',
    cropTag: 'Potato',
    appSubtitle: 'Odisha mandi sell-or-hold advisor',
    formTitle: 'Check latest mandi rate',
    formSubtitle: 'Enter your potato stock and storage costs.',
    cropLabel: 'Crop',
    cropValue: 'Potato',
    cropPlaceholder: 'Potato',
    cropSuggestions: ['Potato', 'Onion', 'Tomato', 'Brinjal', 'Cabbage', 'Paddy'],
    mandiLabel: 'Mandi',
    mandiDatesLabel: 'Available data: {first} to {last}',
    noMandiOption: 'Service not available',
    unitLabel: 'Unit',
    unitShort: { qtl: 'Quintal', kg: 'kg' },
    unitPlural: { qtl: 'quintals', kg: 'kg' },
    quantityLabelByUnit: {
      qtl: 'Quantity (quintals)',
      kg: 'Quantity (kg)'
    },
    storageLabel: 'Storage available',
    storageNone: 'None',
    storageHome: 'Home',
    storageCold: 'Cold',
    storageHintNone: 'No storage: sell at the latest mandi rate to avoid spoilage.',
    storageHintHome: 'Home storage: rent is ₹0; higher spoilage risk over 7–14 days.',
    storageHintCold: 'Cold storage: low spoilage (~2% over 14 days).',
    rentLabelByUnit: {
      qtl: 'Storage rent (₹ / qtl / week)',
      kg: 'Storage rent (₹ / kg / week)'
    },
    transportLabelByUnit: {
      qtl: 'Transport to mandi (₹ / qtl)',
      kg: 'Transport to mandi (₹ / kg)'
    },
    getAdviceBtn: 'Get advice',
    validationCrop: 'Please enter a crop name (for example, Potato).',
    validationQtyByUnit: {
      qtl: 'Enter a quantity between 0.5 and 5,000 quintals.',
      kg: 'Enter a quantity between 50 and 5,00,000 kg.'
    },
    validationNum: 'Rent and transport costs cannot be negative.',
    unsupportedCropTitle: 'Crop coming soon',
    unsupportedCropMessage: 'In progress: advice for {crop} is coming soon. Potato is available now.',
    returnLatestBtn: 'Back to latest price',
    pastModeNotice: 'Past date: {date} — advice using data up to that day only',
    loadingTitle: 'Checking mandi rates and likely price range...',
    loadingDesc: 'Reading recorded modal prices for your selected mandi.',
    errorTitle: 'Could not load mandi advice',
    retryBtn: 'Try again',
    noDataTitle: 'No mandi price data for this selection',
    noDataDesc:
      'Price records are missing for this mandi or date. Choose another date or mandi and try again.',
    offlineCached: 'Offline — showing last saved advice from {date}.',
    offlineNoCache: 'Offline — no saved advice found on this device yet.',
    slipHeading: 'Mandi advice slip',
    slipStaleNotice: 'Press Get advice to update',
    slipQuantityLabel: 'Quantity',
    slipMetaTemplate: '{mandi} · {qty} quintals · {storage}',
    decisionWords: {
      SELL: 'SELL',
      HOLD: 'HOLD',
      NOT_SURE: 'NOT SURE'
    },
    actionHeadlines: {
      SELL: 'Sell now — lock in the latest mandi rate',
      HOLD: 'Hold for {days} days — past movements favor waiting',
      NOT_SURE: 'Price outlook is mixed — decide carefully'
    },
    todayPriceLabel: 'Latest price ({date})',
    pastPriceLabel: 'Latest price ({date})',
    latestPriceRowLabel: 'Latest price ({date})',
    perUnitByUnit: {
      qtl: '/ qtl',
      kg: '/ kg'
    },
    dataDateLabel: 'Price date',
    breakEvenLabel: 'Break-even rise needed',
    beatCostLabel: 'Share of past periods that covered costs',
    breakEvenShort: 'Break-even rise',
    beatCostShort: 'Past periods covering cost',
    comparisonHeading: 'Estimated net return',
    sellNowLabel: 'Sell now',
    holdLowDaysLabel: 'Hold {days} days (low estimate)',
    holdLowLabel: 'Hold (low estimate)',
    diffMoreHold: 'Waiting {days} days may bring about {diff} more (low estimate).',
    diffMoreSell: 'Selling now may pay {diff} more than the low hold estimate.',
    diffSame: 'Holding (low estimate) may give about the same return as selling now.',
    diffNoStorage: 'Without storage, selling now helps protect your {sell} return from spoilage.',
    priceRangeHeadingByUnit: {
      qtl: '7 & 14 day likely range from past price movements (₹ / quintal)',
      kg: '7 & 14 day likely range from past price movements (₹ / kg)'
    },
    latestMarkerLegend: 'Latest price: {price}',
    horizonDays: '{days} days',
    lowCol: 'Low',
    midCol: 'Mid',
    highCol: 'High',
    disclaimerText: 'Advice only, price not guaranteed.',
    assumptionsHeading: 'Cost & rule assumptions',
    assumptionNotConfirmed: 'assumption, not confirmed',
    assumptionsLabels: {
      spoilage7d: '7-day spoilage',
      spoilage14d: '14-day spoilage',
      rentWeek: 'Storage rent (per quintal / week)',
      transport: 'Transport cost (per quintal)',
      holdThreshold: 'HOLD threshold',
      sellThreshold: 'SELL threshold'
    },
    notConnectedYet: 'Not connected yet',
    pastPricesTitle: 'Past prices',
    axisUnitNoteByUnit: {
      qtl: '₹ per quintal',
      kg: '₹ per kg'
    },
    range1m: '1 month',
    range3m: '3 months',
    range1y: '1 year',
    sameTimeLastYear: 'Same time last year',
    statHigh: 'Highest',
    statLow: 'Lowest',
    statAvg: 'Average',
    tapPointPrompt: 'Tap any point on the graph to see its date and price.',
    tapPointMissing: '{date}: No mandi price recorded (missing day)',
    tapPointPast: '{date}: ₹{price} / {unit}',
    tapPointRange: '{date} (likely range): ₹{mid} / {unit} (range ₹{low} – ₹{high})',
    tapPointActual: '{date} (actual): ₹{price} / {unit}',
    tapPointLastYear: '{date} (last year): ₹{price} / {unit}',
    summaryHigher: 'Latest price on {date} (₹{today}) is higher than the 30-day average (₹{avg}).',
    summaryLower: 'Latest price on {date} (₹{today}) is lower than the 30-day average (₹{avg}).',
    summarySame: 'Latest price on {date} (₹{today}) is close to the 30-day average (₹{avg}).',
    summaryNoRecent: 'Recent 30-day average is unavailable because of missing mandi records.',
    todayMarker: 'Latest · {shortDate}',
    legendPast: 'Past prices',
    legendRange: 'Likely range from past price movements',
    legendLastYear: 'Same time last year',
    legendActual: 'What actually happened',
    legendGaps: 'Gaps = missing mandi days',
    messageHeading: 'WhatsApp message preview',
    bubbleMeta: 'Preview',
    phoneLabel: 'Farmer WhatsApp number',
    phonePlaceholder: '91XXXXXXXXXX',
    phoneHint: 'Enter 10 to 15 digits with country code (e.g. 919876543210).',
    consentLabel: 'Farmer agreed to receive this WhatsApp price alert.',
    sendBtn: 'Send via API',
    sendSending: 'Sending...',
    sendSuccessWord: 'Sent',
    sendErrorWord: 'Not sent',
    sendSuccessText: 'Message accepted by WhatsApp. It may take a moment to arrive.',
    sendErrNoConsent: 'Consent required: confirm the farmer agreed before sending.',
    sendErrNotAllowed: 'Number not allowed: this phone number cannot receive alerts yet.',
    sendErrInvalidInput: 'Invalid details: check the phone number and advice inputs.',
    sendErrNotConfigured: 'WhatsApp is not configured on the server yet.',
    sendErrCouldNotSend: 'WhatsApp could not send the message right now. Please try again.',
    sendErrNoNetwork: 'No network connection. Check your internet and try again.',
    sendDemoStatus: 'Demo only: no message was sent',
    sendValidationPhone: 'Enter a valid 12-digit number starting with 91 (e.g. 919876543210).',
    sendValidationConsent: 'Please confirm farmer consent before sending.',
    timeTravelTitle: 'Test on a past date',
    timeTravelDesc:
      'Pick an earlier date to see what advice Fasal Drishti would have given using only prices available up to that day.',
    pastDateLabel: 'Past date',
    pastPickerMissingDates: 'Past date picker is disabled because mandi date range is unavailable.',
    testPastDateBtn: 'Show advice for this date',
    revealActualBtn: 'Reveal what happened',
    revealLoading: 'Checking actual mandi prices after {date}...',
    revealNeedPastAdvice: 'Choose a past date and load advice first to reveal what happened.',
    actualOutcomeHeading: 'What happened next',
    actualAsOfLatestLabel: 'Latest price on {date}',
    actualDayLabel: 'Day {days} ({date})',
    actualRecordedPriceLabel: 'Actual price',
    actualNoPriceRecorded: 'No price recorded that day',
    actualRangeLabel: '{days}-day likely range from past price movements',
    actualInsideRange: 'Inside likely range',
    actualOutsideRange: 'Outside likely range',
    actualRangeUnavailable: 'Likely range unavailable',
    sampleExampleNote: 'example only, not real output',
    outcomeSummary:
      'After {date}, actual mandi prices reached ₹{p7} at day 7 and ₹{p14} at day 14 (vs. ₹{today} on that day).',
    outcomeUnavailable: 'Actual post-date records are not yet available after {date}.',
    footerNote:
      'Fasal Drishti · Pilot mandis: Hindol (Dhenkanal) & Udala (Mayurbhanj) · Advice only, price not guaranteed.',
    langNames: { en: 'English', or: 'ଓଡ଼ିଆ' },
    mandiNames: {
      Hindol: 'Hindol (Dhenkanal)',
      Udala: 'Udala (Mayurbhanj)'
    }
  },
  or: {
    skipToMain: 'ପରାମର୍ଶ ଫର୍ମକୁ ଯାଆନ୍ତୁ',
    appTitle: 'ଫସଲ ଦୃଷ୍ଟି',
    cropTag: 'ଆଳୁ',
    appSubtitle: 'ଓଡ଼ିଶା ମଣ୍ଡି ବିକ୍ରି କିମ୍ବା ରଖିବା ପରାମର୍ଶ',
    formTitle: 'ସର୍ବଶେଷ ମଣ୍ଡି ଦର ଯାଞ୍ଚ କରନ୍ତୁ',
    formSubtitle: 'ଆପଣଙ୍କ ଆଳୁ ପରିମାଣ ଓ ସଂରକ୍ଷଣ ଖର୍ଚ୍ଚ ଦିଅନ୍ତୁ।',
    cropLabel: 'ଫସଲ',
    cropValue: 'ଆଳୁ',
    cropPlaceholder: 'ଆଳୁ / Potato',
    cropSuggestions: ['ଆଳୁ', 'ପିଆଜ', 'ଟମାଟୋ', 'ବାଇଗଣ', 'ବନ୍ଧାକୋବି', 'ଧାନ', 'Potato'],
    mandiLabel: 'ମଣ୍ଡି',
    mandiDatesLabel: 'ଉପଲବ୍ଧ ତଥ୍ୟ: {first} ରୁ {last}',
    noMandiOption: 'ସେବା ଉପଲବ୍ଧ ନାହିଁ',
    unitLabel: 'ଏକକ',
    unitShort: { qtl: 'କ୍ୱିଣ୍ଟାଲ', kg: 'କିଗ୍ରା' },
    unitPlural: { qtl: 'କ୍ୱିଣ୍ଟାଲ', kg: 'କିଗ୍ରା' },
    quantityLabelByUnit: {
      qtl: 'ପରିମାଣ (କ୍ୱିଣ୍ଟାଲ)',
      kg: 'ପରିମାଣ (କିଗ୍ରା)'
    },
    storageLabel: 'ସଂରକ୍ଷଣ ସୁବିଧା',
    storageNone: 'ନାହିଁ',
    storageHome: 'ଘରେ',
    storageCold: 'ଶୀତଳ ଭଣ୍ଡାର',
    storageHintNone: 'ସଂରକ୍ଷଣ ନାହିଁ: ନଷ୍ଟ ହେବାରୁ ବଞ୍ଚିବାକୁ ସର୍ବଶେଷ ଦରରେ ବିକ୍ରି କରନ୍ତୁ।',
    storageHintHome: 'ଘରେ ସଂରକ୍ଷଣ: ଭଡ଼ା ₹0; ୭–୧୪ ଦିନରେ ନଷ୍ଟ ହେବା ଆଶଙ୍କା ଅଧିକ।',
    storageHintCold: 'ଶୀତଳ ଭଣ୍ଡାର: କମ୍ ନଷ୍ଟ (୧୪ ଦିନରେ ପ୍ରାୟ ୨%)।',
    rentLabelByUnit: {
      qtl: 'ଭଣ୍ଡାର ଭଡ଼ା (₹ / କ୍ୱିଣ୍ଟାଲ / ସପ୍ତାହ)',
      kg: 'ଭଣ୍ଡାର ଭଡ଼ା (₹ / କିଗ୍ରା / ସପ୍ତାହ)'
    },
    transportLabelByUnit: {
      qtl: 'ମଣ୍ଡି ପରିବହନ (₹ / କ୍ୱିଣ୍ଟାଲ)',
      kg: 'ମଣ୍ଡି ପରିବହନ (₹ / କିଗ୍ରା)'
    },
    getAdviceBtn: 'ପରାମର୍ଶ ପାଆନ୍ତୁ',
    validationCrop: 'ଦୟାକରି ଏକ ଫସଲର ନାମ ଦିଅନ୍ତୁ (ଯଥା: ଆଳୁ କିମ୍ବା Potato)।',
    validationQtyByUnit: {
      qtl: '୦.୫ ରୁ ୫,୦୦୦ କ୍ୱିଣ୍ଟାଲ ମଧ୍ୟରେ ପରିମାଣ ଦିଅନ୍ତୁ।',
      kg: '୫୦ ରୁ ୫,୦୦,୦୦୦ କିଗ୍ରା ମଧ୍ୟରେ ପରିମାଣ ଦିଅନ୍ତୁ।'
    },
    validationNum: 'ଭଡ଼ା ଏବଂ ପରିବହନ ଖର୍ଚ୍ଚ ବିଯୁକ୍ତ ହୋଇପାରିବ ନାହିଁ।',
    unsupportedCropTitle: 'ଶୀଘ୍ର ଆସୁଛି',
    unsupportedCropMessage: 'କାମ ଚାଲିଛି: {crop} ପାଇଁ ପରାମର୍ଶ ଶୀଘ୍ର ଆସିବ। ବର୍ତ୍ତମାନ ଆଳୁ ପାଇଁ ଉପଲବ୍ଧ।',
    returnLatestBtn: 'ସର୍ବଶେଷ ଦରକୁ ଫେରନ୍ତୁ',
    pastModeNotice: 'ଅତୀତ ତାରିଖ: {date} — କେବଳ ସେହି ଦିନ ପର୍ଯ୍ୟନ୍ତ ଥିବା ତଥ୍ୟ ଆଧାରରେ ପରାମର୍ଶ',
    loadingTitle: 'ମଣ୍ଡି ଦର ଏବଂ ସମ୍ଭାବ୍ୟ ପରିସର ଯାଞ୍ଚ ହେଉଛି...',
    loadingDesc: 'ଆପଣ ବାଛିଥିବା ମଣ୍ଡିର ଦର ତଥ୍ୟ ପଢ଼ାଯାଉଛି।',
    errorTitle: 'ମଣ୍ଡି ପରାମର୍ଶ ଆଣିପାରିଲୁ ନାହିଁ',
    retryBtn: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
    noDataTitle: 'ଏହି ମଣ୍ଡି କିମ୍ବା ତାରିଖ ପାଇଁ ଦର ତଥ୍ୟ ନାହିଁ',
    noDataDesc:
      'ଏହି ତାରିଖ କିମ୍ବା ମଣ୍ଡିର ଦର ରେକର୍ଡ ମିଳିଲା ନାହିଁ। ଅନ୍ୟ ତାରିଖ କିମ୍ବା ମଣ୍ଡି ବାଛନ୍ତୁ।',
    offlineCached: 'ଅଫଲାଇନ୍ — {date} ର ଶେଷ ସଞ୍ଚିତ ପରାମର୍ଶ ଦେଖାଯାଉଛି।',
    offlineNoCache: 'ଅଫଲାଇନ୍ — ଏହି ଫୋନରେ ପୂର୍ବରୁ କୌଣସି ପରାମର୍ଶ ସଞ୍ଚିତ ନାହିଁ।',
    slipHeading: 'ମଣ୍ଡି ପରାମର୍ଶ ପର୍ଚ୍ଚି',
    slipStaleNotice: 'ଅପଡେଟ୍ କରିବାକୁ "ପରାମର୍ଶ ପାଆନ୍ତୁ" ଦବାନ୍ତୁ',
    slipQuantityLabel: 'ପରିମାଣ',
    slipMetaTemplate: '{mandi} · {qty} କ୍ୱିଣ୍ଟାଲ · {storage}',
    decisionWords: {
      SELL: 'ଆଜି ବିକ୍ରି',
      HOLD: 'ରଖନ୍ତୁ',
      NOT_SURE: 'ନିଶ୍ଚିତ ନୁହେଁ'
    },
    actionHeadlines: {
      SELL: 'ଏବେ ବିକ୍ରି କରନ୍ତୁ — ସର୍ବଶେଷ ମଣ୍ଡି ଦର ନିଶ୍ଚିତ କରନ୍ତୁ',
      HOLD: '{days} ଦିନ ରଖନ୍ତୁ — ଦର ବଢ଼ିବା ଆଶା ଅଛି',
      NOT_SURE: 'ଦର ସ୍ଥିତି ମିଶ୍ରିତ — ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ'
    },
    todayPriceLabel: 'ସର୍ବଶେଷ ଦର ({date})',
    pastPriceLabel: 'ସର୍ବଶେଷ ଦର ({date})',
    latestPriceRowLabel: 'ସର୍ବଶେଷ ଦର ({date})',
    perUnitByUnit: {
      qtl: '/ କ୍ୱିଣ୍ଟାଲ',
      kg: '/ କିଗ୍ରା'
    },
    dataDateLabel: 'ଦର ତାରିଖ',
    breakEvenLabel: 'ଖର୍ଚ୍ଚ ଉଠିବା ପାଇଁ ଆବଶ୍ୟକ ବୃଦ୍ଧି',
    beatCostLabel: 'ଖର୍ଚ୍ଚ ଉଠାଇଥିବା ପୂର୍ବ ସମୟର ଅଂଶ',
    breakEvenShort: 'ଆବଶ୍ୟକ ବୃଦ୍ଧି',
    beatCostShort: 'ଖର୍ଚ୍ଚ ଉଠାଇଥିବା ସମୟ',
    comparisonHeading: 'ଆନୁମାନିକ ନିଟ୍ ଆୟ',
    sellNowLabel: 'ଏବେ ବିକ୍ରି',
    holdLowDaysLabel: '{days} ଦିନ ରଖିଲେ (ସର୍ବନିମ୍ନ ଆକଳନ)',
    holdLowLabel: 'ରଖିଲେ (ସର୍ବନିମ୍ନ ଆକଳନ)',
    diffMoreHold: '{days} ଦିନ ଅପେକ୍ଷା କଲେ ପ୍ରାୟ {diff} ଅଧିକ ମିଳିପାରେ (ସର୍ବନିମ୍ନ ଆକଳନ)।',
    diffMoreSell: 'ଏବେ ବିକ୍ରି କଲେ ସର୍ବନିମ୍ନ ରଖିବା ଆକଳନ ଠାରୁ {diff} ଅଧିକ ମିଳିପାରେ।',
    diffSame: 'ରଖିଲେ (ସର୍ବନିମ୍ନ ଆକଳନ) ଏବଂ ଏବେ ବିକ୍ରି କଲେ ପ୍ରାୟ ସମାନ ଆୟ ହୋଇପାରେ।',
    diffNoStorage: 'ସଂରକ୍ଷଣ ନଥିବାରୁ ଏବେ ବିକ୍ରି କଲେ ଆପଣଙ୍କ {sell} ଆୟ ସୁରକ୍ଷିତ ରହିପାରେ।',
    priceRangeHeadingByUnit: {
      qtl: 'ପୂର୍ବ ଦର ଗତିବିଧିରୁ ୭ ଓ ୧୪ ଦିନିଆ ସମ୍ଭାବ୍ୟ ପରିସର (₹ / କ୍ୱିଣ୍ଟାଲ)',
      kg: 'ପୂର୍ବ ଦର ଗତିବିଧିରୁ ୭ ଓ ୧୪ ଦିନିଆ ସମ୍ଭାବ୍ୟ ପରିସର (₹ / କିଗ୍ରା)'
    },
    latestMarkerLegend: 'ସର୍ବଶେଷ ଦର: {price}',
    horizonDays: '{days} ଦିନ',
    lowCol: 'ସର୍ବନିମ୍ନ',
    midCol: 'ମଧ୍ୟମ',
    highCol: 'ସର୍ବାଧିକ',
    disclaimerText: 'ଏହା କେବଳ ପରାମର୍ଶ, ଦରର କୌଣସି ଗ୍ୟାରେଣ୍ଟି ନାହିଁ।',
    assumptionsHeading: 'ଖର୍ଚ୍ଚ ଓ ନିୟମ ଅନୁମାନ',
    assumptionNotConfirmed: 'ଅନୁମାନ, ନିଶ୍ଚିତ ନୁହେଁ',
    assumptionsLabels: {
      spoilage7d: '୭-ଦିନ ନଷ୍ଟ ହାର',
      spoilage14d: '୧୪-ଦିନ ନଷ୍ଟ ହାର',
      rentWeek: 'ଭଣ୍ଡାର ଭଡ଼ା (ପ୍ରତି କ୍ୱିଣ୍ଟାଲ / ସପ୍ତାହ)',
      transport: 'ପରିବହନ ଖର୍ଚ୍ଚ (ପ୍ରତି କ୍ୱିଣ୍ଟାଲ)',
      holdThreshold: 'ରଖିବା ସୀମା (HOLD)',
      sellThreshold: 'ବିକ୍ରି ସୀମା (SELL)'
    },
    notConnectedYet: 'ଏପର୍ଯ୍ୟନ୍ତ ସଂଯୁକ୍ତ ନୁହେଁ',
    pastPricesTitle: 'ପୂର୍ବ ଦର',
    axisUnitNoteByUnit: {
      qtl: 'କ୍ୱିଣ୍ଟାଲ ପିଛା ₹',
      kg: 'କିଗ୍ରା ପିଛା ₹'
    },
    range1m: '୧ ମାସ',
    range3m: '୩ ମାସ',
    range1y: '୧ ବର୍ଷ',
    sameTimeLastYear: 'ଗତ ବର୍ଷ ଏହି ସମୟ',
    statHigh: 'ସର୍ବାଧିକ',
    statLow: 'ସର୍ବନିମ୍ନ',
    statAvg: 'ହାରାହାରି',
    tapPointPrompt: 'ତାରିଖ ଓ ଦର ଦେଖିବାକୁ ଗ୍ରାଫର ଯେକୌଣସି ବିନ୍ଦୁରେ ଛୁଅଁନ୍ତୁ।',
    tapPointMissing: '{date}: ମଣ୍ଡି ଦର ରେକର୍ଡ ହୋଇନାହିଁ (ଖାଲି ଦିନ)',
    tapPointPast: '{date}: ₹{price} / {unit}',
    tapPointRange: '{date} (ସମ୍ଭାବ୍ୟ ପରିସର): ₹{mid} / {unit} (₹{low} – ₹{high})',
    tapPointActual: '{date} (ପ୍ରକୃତ ଦର): ₹{price} / {unit}',
    tapPointLastYear: '{date} (ଗତ ବର୍ଷ): ₹{price} / {unit}',
    summaryHigher: '{date} ର ସର୍ବଶେଷ ଦର (₹{today}) ୩୦-ଦିନର ହାରାହାରି ଦର (₹{avg}) ଠାରୁ ଅଧିକ ଅଛି।',
    summaryLower: '{date} ର ସର୍ବଶେଷ ଦର (₹{today}) ୩୦-ଦିନର ହାରାହାରି ଦର (₹{avg}) ଠାରୁ କମ୍ ଅଛି।',
    summarySame: '{date} ର ସର୍ବଶେଷ ଦର (₹{today}) ୩୦-ଦିନର ହାରାହାରି ଦର (₹{avg}) ପାଖାପାଖି ଅଛି।',
    summaryNoRecent: 'କିଛି ଦିନର ତଥ୍ୟ ନଥିବାରୁ ୩୦-ଦିନର ହାରାହାରି ହିସାବ ହୋଇପାରିଲା ନାହିଁ।',
    todayMarker: 'ସର୍ବଶେଷ · {shortDate}',
    legendPast: 'ପୂର୍ବ ଦର',
    legendRange: 'ପୂର୍ବ ଦର ଗତିବିଧିରୁ ସମ୍ଭାବ୍ୟ ପରିସର',
    legendLastYear: 'ଗତ ବର୍ଷ ଏହି ସମୟ',
    legendActual: 'ପ୍ରକୃତରେ କ’ଣ ହେଲା',
    legendGaps: 'ଖାଲି ଅଂଶ = ଦର ନଥିବା ଦିନ',
    messageHeading: 'ହ୍ୱାଟସ୍‌ଆପ୍ ସନ୍ଦେଶ ପ୍ରିଭ୍ୟୁ',
    bubbleMeta: 'ପ୍ରିଭ୍ୟୁ',
    phoneLabel: 'ଚାଷୀଙ୍କ ହ୍ୱାଟସ୍‌ଆପ୍ ନମ୍ବର',
    phonePlaceholder: '91XXXXXXXXXX',
    phoneHint: 'ଦେଶ କୋଡ୍ ସହିତ ୧୦ ରୁ ୧୫ ଅଙ୍କର ନମ୍ବର ଦିଅନ୍ତୁ (ଯଥା 919876543210)।',
    consentLabel: 'ଚାଷୀ ଏହି ହ୍ୱାଟସ୍‌ଆପ୍ ଦର ସୂଚନା ପାଇବାକୁ ସମ୍ମତି ଦେଇଛନ୍ତି।',
    sendBtn: 'API ଦ୍ୱାରା ପଠାନ୍ତୁ',
    sendSending: 'ପଠାଯାଉଛି...',
    sendSuccessWord: 'ପଠାଗଲା',
    sendErrorWord: 'ପଠାଯାଇନାହିଁ',
    sendSuccessText: 'WhatsApp ଦ୍ୱାରା ସନ୍ଦେଶ ଗ୍ରହଣ କରାଯାଇଛି। ପହଞ୍ଚିବାକୁ କିଛି ସମୟ ଲାଗିପାରେ।',
    sendErrNoConsent: 'ସମ୍ମତି ଆବଶ୍ୟକ: ପଠାଇବା ପୂର୍ବରୁ ଚାଷୀଙ୍କ ସମ୍ମତି ଚିହ୍ନଟ କରନ୍ତୁ।',
    sendErrNotAllowed: 'ନମ୍ବର ଅନୁମୋଦିତ ନୁହେଁ: ଏହି ନମ୍ବରକୁ ସନ୍ଦେଶ ପଠାଇବାର ଅନୁମତି ନାହିଁ।',
    sendErrInvalidInput: 'ଅବୈଧ ତଥ୍ୟ: ଦୟାକରି ଫୋନ୍ ନମ୍ବର ଏବଂ ପରାମର୍ଶ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।',
    sendErrNotConfigured: 'ସର୍ଭରରେ WhatsApp ସେବା ସେଟ୍ ହୋଇନାହିଁ।',
    sendErrCouldNotSend: 'WhatsApp ଏବେ ସନ୍ଦେଶ ପଠାଇପାରିଲା ନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    sendErrNoNetwork: 'ନେଟୱର୍କ ସଂଯୋଗ ନାହିଁ। ଦୟାକରି ଇଣ୍ଟରନେଟ୍ ଯାଞ୍ଚ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    sendDemoStatus: 'କେବଳ ଡେମୋ: କୌଣସି ସନ୍ଦେଶ ପଠାଯାଇ ନାହିଁ',
    sendValidationPhone: '91 ରୁ ଆରମ୍ଭ ହେଉଥିବା ୧୨ ଅଙ୍କ ବିଶିଷ୍ଟ ସଠିକ୍ ନମ୍ବର ଦିଅନ୍ତୁ (ଯଥା 919876543210)।',
    sendValidationConsent: 'ପଠାଇବା ପୂର୍ବରୁ ଚାଷୀଙ୍କ ସମ୍ମତି ଚିହ୍ନଟ କରନ୍ତୁ।',
    timeTravelTitle: 'ଅତୀତ ତାରିଖରେ ପରୀକ୍ଷା କରନ୍ତୁ',
    timeTravelDesc:
      'କେବଳ ସେହି ଦିନ ପର୍ଯ୍ୟନ୍ତ ଥିବା ଦର ତଥ୍ୟ ଆଧାରରେ ସେଦିନ କି ପରାମର୍ଶ ମିଳିଥାନ୍ତା ଦେଖିବାକୁ ଏକ ପୂର୍ବ ତାରିଖ ବାଛନ୍ତୁ।',
    pastDateLabel: 'ପୂର୍ବ ତାରିଖ',
    pastPickerMissingDates: 'ଏହି ମଣ୍ଡି ପାଇଁ ତାରିଖ ସୀମା ନଥିବାରୁ ଅତୀତ ତାରିଖ ବଛା ବନ୍ଦ ଅଛି।',
    testPastDateBtn: 'ଏହି ତାରିଖ ପାଇଁ ପରାମର୍ଶ ଦେଖନ୍ତୁ',
    revealActualBtn: 'ପ୍ରକୃତରେ କ’ଣ ହେଲା ଦେଖନ୍ତୁ',
    revealLoading: '{date} ପରେ କ’ଣ ଘଟିଲା ଯାଞ୍ଚ ହେଉଛି...',
    revealNeedPastAdvice: 'ପ୍ରଥମେ ଏକ ଅତୀତ ତାରିଖ ପାଇଁ ପରାମର୍ଶ ଦେଖନ୍ତୁ।',
    actualOutcomeHeading: 'ପରେ କ’ଣ ଘଟିଲା',
    actualAsOfLatestLabel: '{date} ର ସର୍ବଶେଷ ଦର',
    actualDayLabel: '{days}ମ ଦିନ ({date})',
    actualRecordedPriceLabel: 'ପ୍ରକୃତ ଦର',
    actualNoPriceRecorded: 'ସେହି ଦିନ କୌଣସି ଦର ରେକର୍ଡ ହୋଇନାହିଁ',
    actualRangeLabel: '{days}-ଦିନିଆ ପୂର୍ବ ଦର ଗତିବିଧିରୁ ସମ୍ଭାବ୍ୟ ପରିସର',
    actualInsideRange: 'ସମ୍ଭାବ୍ୟ ପରିସର ଭିତରେ',
    actualOutsideRange: 'ସମ୍ଭାବ୍ୟ ପରିସର ବାହାରେ',
    actualRangeUnavailable: 'ସମ୍ଭାବ୍ୟ ପରିସର ଉପଲବ୍ଧ ନାହିଁ',
    sampleExampleNote: 'କେବଳ ଉଦାହରଣ, ପ୍ରକୃତ ଫଳାଫଳ ନୁହେଁ',
    outcomeSummary:
      '{date} ପରେ ୭ମ ଦିନରେ ପ୍ରକୃତ ଦର ₹{p7} ଏବଂ ୧୪ତମ ଦିନରେ ₹{p14} ହୋଇଥିଲା (ସେଦିନ ₹{today} ଥିଲା)।',
    outcomeUnavailable: '{date} ପରର ପ୍ରକୃତ ଦର ତଥ୍ୟ ଏପର୍ଯ୍ୟନ୍ତ ଉପଲବ୍ଧ ନାହିଁ।',
    footerNote:
      'ଫସଲ ଦୃଷ୍ଟି · ପାଇଲଟ୍ ମଣ୍ଡି: ହିନ୍ଦୋଳ (ଢେଙ୍କାନାଳ) ଓ ଉଦଳା (ମୟୂରଭଞ୍ଜ) · ଏହା କେବଳ ପରାମର୍ଶ, ଦରର କୌଣସି ଗ୍ୟାରେଣ୍ଟି ନାହିଁ।',
    langNames: { en: 'English', or: 'ଓଡ଼ିଆ' },
    mandiNames: {
      Hindol: 'ହିନ୍ଦୋଳ (ଢେଙ୍କାନାଳ)',
      Udala: 'ଉଦଳା (ମୟୂରଭଞ୍ଜ)'
    }
  }
};

export function getPack(lang: Language): TranslationPack {
  return STRINGS[lang];
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.keys(vars).reduce((acc, key) => {
    return acc.split('{' + key + '}').join(String(vars[key]));
  }, template);
}

export function formatRupees(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}
