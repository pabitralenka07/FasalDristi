export type LandOption = 'own' | 'small' | 'landless';
export type BudgetOption = 'low' | 'medium' | 'loan';
export type InterestOption =
  | 'processing'
  | 'storage'
  | 'allied'
  | 'machinery'
  | 'group';

export interface AgriBusinessIdea {
  id: string;
  title: string;
  titleOr: string;
  tagline: string;
  taglineOr: string;
  landFit: LandOption[];
  budgetFit: BudgetOption[];
  interestArea: InterestOption;
  summary: string;
  summaryOr: string;
  requirements: string[];
  requirementsOr: string[];
  documents: string[];
  documentsOr: string[];
  whereToStart: string;
  whereToStartOr: string;
  matchingSchemeNos: number[];
  sampleCalc: {
    setupCost: number;
    monthlyCost: number;
    monthlySales: number;
    subsidyPct: number;
  };
}

export const AGRI_BUSINESS_IDEAS: AgriBusinessIdea[] = [
  {
    id: 'potato-processing',
    title: 'Potato Chips, Flakes & Grading Unit',
    titleOr: 'ଆଳୁ ଚିପ୍ସ, ପାଉଡର ଓ ଗ୍ରେଡିଂ ୟୁନିଟ୍',
    tagline: 'Turn low-price harvest-glut potatoes into higher-value packaged snacks or graded bags.',
    taglineOr: 'ଅମଳ ସମୟର ଶସ୍ତା ଆଳୁକୁ ପ୍ୟାକେଟ୍ ଚିପ୍ସ କିମ୍ବା ଗ୍ରେଡିଂ କରି ଅଧିକ ଦରରେ ବିକ୍ରି କରନ୍ତୁ।',
    landFit: ['own', 'small'],
    budgetFit: ['medium', 'loan'],
    interestArea: 'processing',
    summary:
      'During peak potato harvest in Odisha, raw mandi rates often drop. By sorting potatoes by size and turning surplus stock into washed/graded retail packs, chips, or dried flakes, a farmer or small group can sell directly to local haats, grocery stores, and schools at higher margins.',
    summaryOr:
      'ଅମଳ ସମୟରେ ମଣ୍ଡିରେ ଆଳୁ ଦର କମିଗଲେ ଚାଷୀଙ୍କୁ କ୍ଷତି ହୁଏ। ଆଳୁକୁ ଆକାର ଅନୁସାରେ ବାଛି ପ୍ୟାକିଂ କରିବା କିମ୍ବା ଚିପ୍ସ ଓ ଶୁଖିଲା ଫ୍ଲେକ୍ସ ତିଆରି କରି ସ୍ଥାନୀୟ ବଜାର ଓ ଦୋକାନରେ ବିକ୍ରି କଲେ ଅଧିକ ଲାଭ ମିଳେ।',
    requirements: [
      'Clean covered room (200–400 sq ft) with water and single-phase electricity',
      'Slicer, fryer/dryer, weighing scale, and food-grade sealing machine',
      'Local food safety registration (FSSAI basic) for packaged retail sales',
    ],
    requirementsOr: [
      'ପାଣି ଓ ବିଜୁଳି ସୁବିଧା ଥିବା ୨୦୦–୪୦୦ ବର୍ଗଫୁଟ ସଫା ଘର',
      'ସ୍ଲାଇସର୍, ଫ୍ରାୟର୍/ଡ୍ରାୟର୍, ଓଜନ ମେସିନ୍ ଏବଂ ପ୍ୟାକେଟ୍ ସିଲିଂ ମେସିନ୍',
      'ପ୍ୟାକେଟ୍ ଖାଦ୍ୟ ବିକ୍ରି ପାଇଁ ମୌଳିକ FSSAI ପଞ୍ଜୀକରଣ',
    ],
    documents: [
      'Aadhaar card & bank passbook',
      'Room ownership or lease agreement',
      'Short project cost estimate for MKUY / bank loan',
    ],
    documentsOr: [
      'ଆଧାର କାର୍ଡ ଓ ବ୍ୟାଙ୍କ ପାସବୁକ୍',
      'ଘର ମାଲିକାନା କିମ୍ବା ଭଡ଼ା ଚୁକ୍ତିନାମା',
      'MKUY / ବ୍ୟାଙ୍କ ଋଣ ପାଇଁ ସରଳ ପ୍ରକଳ୍ପ ଖର୍ଚ୍ଚ ତାଲିକା',
    ],
    whereToStart:
      'Consult your District Horticulture / Agriculture Office or apply via agri.odisha.gov.in under MKUY.',
    whereToStartOr:
      'ଜିଲ୍ଲା ଉଦ୍ୟାନ କୃଷି / କୃଷି କାର୍ଯ୍ୟାଳୟରେ ପରାମର୍ଶ ନିଅନ୍ତୁ କିମ୍ବା agri.odisha.gov.in ରେ MKUY ଅଧୀନରେ ଆବେଦନ କରନ୍ତୁ।',
    matchingSchemeNos: [14, 9],
    sampleCalc: {
      setupCost: 180000,
      monthlyCost: 32000,
      monthlySales: 52000,
      subsidyPct: 30,
    },
  },
  {
    id: 'mini-storage',
    title: 'Ventilated Warehouse or Mini Cold Room',
    titleOr: 'ପବନ ଚଳାଚଳ ଗୋଦାମ କିମ୍ବା ଛୋଟ ଶୀତଳ ଭଣ୍ଡାର',
    tagline: 'Store your own crop safely and earn storage rent from neighboring farmers.',
    taglineOr: 'ନିଜ ଫସଲ ସୁରକ୍ଷିତ ରଖିବା ସହ ପାଖ ଚାଷୀଙ୍କ ଠାରୁ ଭଣ୍ଡାର ଭଡ଼ା ଆୟ କରନ୍ତୁ।',
    landFit: ['own'],
    budgetFit: ['loan'],
    interestArea: 'storage',
    summary:
      'Many Odisha blocks lack nearby cold storage, forcing growers to sell potatoes immediately at low harvest prices. Farmers or FPOs can set up a shaded ventilated store or solar-assisted mini cold room to protect produce for 2–4 months and rent racks to local growers.',
    summaryOr:
      'ପାଖରେ ଶୀତଳ ଭଣ୍ଡାର ନଥିବାରୁ ଅନେକ ଚାଷୀ ଶସ୍ତାରେ ଆଳୁ ବିକ୍ରି କରିବାକୁ ବାଧ୍ୟ ହୁଅନ୍ତି। ଚାଷୀ କିମ୍ବା FPO ପବନ ଚଳାଚଳ ଗୋଦାମ କିମ୍ବା ଛୋଟ ଶୀତଳ ଭଣ୍ଡାର କରି ନିଜ ଫସଲ ରଖିପାରିବେ ଏବଂ ଅନ୍ୟ ଚାଷୀଙ୍କୁ ଭଡ଼ାରେ ଦେଇ ଆୟ କରିପାରିବେ।',
    requirements: [
      'Road-accessible plot near a mandi or vegetable cluster',
      'Insulated shed/crates, temperature/humidity monitor, and backup power',
      'Clear per-quintal weekly rent and spoilage recordkeeping',
    ],
    requirementsOr: [
      'ମଣ୍ଡି କିମ୍ବା ପନିପରିବା ଚାଷ ଅଞ୍ଚଳ ପାଖରେ ରାସ୍ତା ସଂଯୋଗ ଥିବା ଜମି',
      'ଛାୟାଯୁକ୍ତ ଗୋଦାମ/କ୍ରେଟ୍, ତାପମାତ୍ରା ମାପ ଯନ୍ତ୍ର ଏବଂ ବିଦ୍ୟୁତ୍ ବ୍ୟାକଅପ୍',
      'ସାପ୍ତାହିକ ଭଡ଼ା ଓ ଷ୍ଟକ୍ ହିସାବ ରଖିବା ପାଇଁ ଖାତା',
    ],
    documents: [
      'Land RoR (Patta) & Aadhaar',
      'Bank account & FPO/SHG registration (if group-led)',
      'Detailed project report (DPR) for AIF / MKUY financing',
    ],
    documentsOr: [
      'ଜମି ପଟ୍ଟା ଓ ଆଧାର କାର୍ଡ',
      'ବ୍ୟାଙ୍କ ଖାତା ଏବଂ FPO/SHG ପଞ୍ଜୀକରଣ (ଦଳଗତ ହେଲେ)',
      'AIF / MKUY ଋଣ ପାଇଁ ପ୍ରକଳ୍ପ ବିବରଣୀ (DPR)',
    ],
    whereToStart:
      'Contact your District Agriculture Office or participating bank for AIF interest subvention and MKUY support.',
    whereToStartOr:
      'AIF ସୁଧ ରିହାତି ଓ MKUY ସହାୟତା ପାଇଁ ଜିଲ୍ଲା କୃଷି କାର୍ଯ୍ୟାଳୟ କିମ୍ବା ବ୍ୟାଙ୍କ ଶାଖାରେ ଯୋଗାଯୋଗ କରନ୍ତୁ।',
    matchingSchemeNos: [9, 14],
    sampleCalc: {
      setupCost: 500000,
      monthlyCost: 18000,
      monthlySales: 42000,
      subsidyPct: 35,
    },
  },
  {
    id: 'mushroom-unit',
    title: 'Oyster & Paddy-Straw Mushroom Unit',
    titleOr: 'ପାଳ ଛତୁ ଓ ଓଏଷ୍ଟର ଛତୁ ଚାଷ ୟୁନିଟ୍',
    tagline: 'Fast 25–35 day harvest cycle using paddy straw in a small backyard shed.',
    taglineOr: 'ଘର ବାଡ଼ିରେ ପାଳ କୁଟା ବ୍ୟବହାର କରି ୨୫–୩୫ ଦିନରେ ଶୀଘ୍ର ଆୟ ଦେଉଥିବା ବ୍ୟବସାୟ।',
    landFit: ['own', 'small', 'landless'],
    budgetFit: ['low', 'medium'],
    interestArea: 'allied',
    summary:
      'Mushroom cultivation requires very little space and turns abundant Odisha paddy straw into high-demand daily protein. With a shaded bamboo/thatch shed, clean spawn, and regular moisture control, farmers can begin harvesting within 3–4 weeks.',
    summaryOr:
      'ଛତୁ ଚାଷ ପାଇଁ ବହୁତ କମ୍ ଜାଗା ଦରକାର ହୁଏ ଏବଂ ସହଜରେ ମିଳୁଥିବା ଧାନ ପାଳରୁ ଭଲ ଆୟ ହୁଏ। ଛାୟାଯୁକ୍ତ ବାଉଁଶ କୁଡ଼ିଆ, ଭଲ ମଞ୍ଜି (spawn) ଓ ନିୟମିତ ପାଣି ସିଞ୍ଚନ କରି ୩–୪ ସପ୍ତାହରେ ଅମଳ ଆରମ୍ଭ କରିହୁଏ।',
    requirements: [
      'Shaded bamboo or asbestos-free shed (150–300 sq ft) with clean water',
      'Paddy straw, quality mushroom spawn, polybags, and sprayer',
      '2–3 days practical training from KVK (Krishi Vigyan Kendra) or Block office',
    ],
    requirementsOr: [
      'ସଫା ପାଣି ସୁବିଧା ଥିବା ଛାୟାଯୁକ୍ତ କୁଡ଼ିଆ (୧୫୦–୩୦୦ ବର୍ଗଫୁଟ)',
      'ଧାନ ପାଳ, ଉନ୍ନତ ଛତୁ ମଞ୍ଜି (spawn), ପଲିଥିନ୍ ଓ ସ୍ପ୍ରେୟର୍',
      'KVK କିମ୍ବା ବ୍ଲକ୍ କାର୍ଯ୍ୟାଳୟରୁ ୨–୩ ଦିନର ବ୍ୟବହାରିକ ତାଲିମ',
    ],
    documents: [
      'Aadhaar card & bank passbook',
      'JLG / SHG group resolution (if landless or group-based)',
      'Training certificate from KVK / agriculture department (helpful for subsidies)',
    ],
    documentsOr: [
      'ଆଧାର କାର୍ଡ ଓ ବ୍ୟାଙ୍କ ପାସବୁକ୍',
      'JLG / SHG ଦଳଗତ ପ୍ରସ୍ତାବ (ଭୂମିହୀନ କିମ୍ବା ଦଳଗତ ହେଲେ)',
      'KVK / କୃଷି ବିଭାଗର ତାଲିମ ପ୍ରମାଣପତ୍ର',
    ],
    whereToStart:
      'Visit your nearest Krishi Vigyan Kendra (KVK) for spawn & training, and check MKUY / BALARAM at the Block office.',
    whereToStartOr:
      'ତାଲିମ ଓ ମଞ୍ଜି ପାଇଁ ନିକଟସ୍ଥ KVK ଯାଆନ୍ତୁ ଏବଂ MKUY / BALARAM ପାଇଁ ବ୍ଲକ୍ କୃଷି କାର୍ଯ୍ୟାଳୟରେ ପଚାରନ୍ତୁ।',
    matchingSchemeNos: [14, 15],
    sampleCalc: {
      setupCost: 35000,
      monthlyCost: 9000,
      monthlySales: 21000,
      subsidyPct: 25,
    },
  },
  {
    id: 'dairy-allied',
    title: 'Small Dairy & Vermicompost Unit',
    titleOr: 'ଗୋପାଳନ ଓ ଜିଆଖତ (ଭର୍ମିକମ୍ପୋଷ୍ଟ) ୟୁନିଟ୍',
    tagline: 'Daily milk income paired with organic compost for your potato and vegetable fields.',
    taglineOr: 'ପ୍ରତିଦିନ କ୍ଷୀର ବିକ୍ରିରୁ ଆୟ ସହିତ ଆଳୁ ଓ ପନିପରିବା ଚାଷ ପାଇଁ ଜୈବିକ ଖତ।',
    landFit: ['own', 'small'],
    budgetFit: ['medium', 'loan'],
    interestArea: 'allied',
    summary:
      'Combining 2–4 dairy cows with a simple vermicompost pit creates two income streams: daily milk sales through local OMFED/cooperative societies, and rich organic manure that cuts chemical fertilizer costs for potato and vegetable crops.',
    summaryOr:
      '୨–୪ଟି ଗାଈ ପାଳନ ସହ ଜିଆଖତ ଟାଙ୍କି କଲେ ଦୁଇଟି ଲାଭ ମିଳେ: OMFED କିମ୍ବା ସ୍ଥାନୀୟ ସମିତିରେ ପ୍ରତିଦିନ କ୍ଷୀର ବିକ୍ରିରୁ ନଗଦ ଆୟ, ଏବଂ ଆଳୁ ଓ ପନିପରିବା ଚାଷ ପାଇଁ ଉତ୍ତମ ଜୈବିକ ଖତ।',
    requirements: [
      'Ventilated cattle shed, clean drinking water, and green fodder plot/supply',
      'Brick or HDPE vermicompost beds and earthworms',
      'Veterinary vaccination schedule and cooperative milk collection link',
    ],
    requirementsOr: [
      'ପବନ ଚଳାଚଳ ଗୁହାଳ, ସଫା ପାଣି ଏବଂ ସବୁଜ ଘାସ ବ୍ୟବସ୍ଥା',
      'ଇଟା କିମ୍ବା HDPE ଜିଆଖତ ବେଡ୍ ଏବଂ ଜିଆ',
      'ପ୍ରାଣୀ ଚିକିତ୍ସାଳୟରୁ ଟୀକାକରଣ ଏବଂ କ୍ଷୀର ସମିତି ସହ ସଂଯୋଗ',
    ],
    documents: [
      'Aadhaar, bank passbook & land/shed proof',
      'Livestock health / purchase estimate',
      'MKUY project form (for dairy subsidy) or KCC allied credit application',
    ],
    documentsOr: [
      'ଆଧାର, ବ୍ୟାଙ୍କ ପାସବୁକ୍ ଏବଂ ଜମି/ଗୁହାଳ ପ୍ରମାଣ',
      'ପଶୁ ସ୍ୱାସ୍ଥ୍ୟ ଓ କ୍ରୟ ଆକଳନ',
      'MKUY ଆବେଦନ ଫର୍ମ କିମ୍ବା KCC ଆନୁଷଙ୍ଗିକ ଋଣ ଆବେଦନ',
    ],
    whereToStart:
      'Visit your Block Veterinary / Agriculture Office and apply via MKUY on agri.odisha.gov.in.',
    whereToStartOr:
      'ବ୍ଲକ୍ ପ୍ରାଣୀ ଚିକିତ୍ସା / କୃଷି କାର୍ଯ୍ୟାଳୟରେ ଯୋଗାଯୋଗ କରନ୍ତୁ ଏବଂ agri.odisha.gov.in ରେ MKUY ପାଇଁ ଆବେଦନ କରନ୍ତୁ।',
    matchingSchemeNos: [14, 3],
    sampleCalc: {
      setupCost: 220000,
      monthlyCost: 16000,
      monthlySales: 31000,
      subsidyPct: 30,
    },
  },
  {
    id: 'machinery-rental',
    title: 'Farm Machinery Rental (Custom Hiring)',
    titleOr: 'କୃଷି ଯନ୍ତ୍ରପାତି ଭଡ଼ା ସେବା',
    tagline: 'Rent out a power tiller, potato planter, or sprayer to nearby growers per hour or acre.',
    taglineOr: 'ପାୱାର ଟିଲର୍, ଆଳୁ ରୋପଣ ଯନ୍ତ୍ର କିମ୍ବା ସ୍ପ୍ରେୟର୍ ପାଖ ଚାଷୀଙ୍କୁ ଘଣ୍ଟା ବା ଏକର ହିସାବରେ ଭଡ଼ାରେ ଦିଅନ୍ତୁ।',
    landFit: ['own', 'small'],
    budgetFit: ['medium', 'loan'],
    interestArea: 'machinery',
    summary:
      'Small farmers rarely afford expensive machines for only a few days of use per season. Buying a power tiller, rotavator, or battery/power sprayer with government subsidy lets you finish your own field work first and earn steady rental fees across neighboring villages.',
    summaryOr:
      'କ୍ଷୁଦ୍ର ଚାଷୀ ନିଜ ପାଇଁ ଦାମୀ ଯନ୍ତ୍ର କିଣିପାରନ୍ତି ନାହିଁ। ସରକାରୀ ସବସିଡିରେ ପାୱାର ଟିଲର୍, ରୋଟାଭେଟର୍ କିମ୍ବା ସ୍ପ୍ରେୟର୍ କିଣିଲେ ନିଜ ଜମି କାମ ସାରି ପାଖ ଗାଁର ଚାଷୀଙ୍କୁ ଭଡ଼ାରେ ଦେଇ ଭଲ ରୋଜଗାର କରିହେବ।',
    requirements: [
      'Lockable parking shed and basic tool kit for regular maintenance',
      'Operator skill (driving/servicing power tiller or sprayer)',
      'Clear per-hour or per-acre rate card for Kharif and Rabi seasons',
    ],
    requirementsOr: [
      'ଯନ୍ତ୍ର ରଖିବା ପାଇଁ ସୁରକ୍ଷିତ ଘର ଏବଂ ମରାମତି ଯନ୍ତ୍ରପାତି',
      'ଯନ୍ତ୍ର ଚଳାଇବା ଓ ସାଧାରଣ ମରାମତି ଦକ୍ଷତା',
      'ଖରିଫ୍ ଓ ରବି ଋତୁ ପାଇଁ ଘଣ୍ଟା ବା ଏକର ପିଛା ସ୍ପଷ୍ଟ ଭଡ଼ା ତାଲିକା',
    ],
    documents: [
      'Aadhaar, bank account & land record / farmer ID',
      'Authorized dealer quotation for the machine',
      'SMAM subsidy registration confirmation',
    ],
    documentsOr: [
      'ଆଧାର, ବ୍ୟାଙ୍କ ଖାତା ଏବଂ ଜମି ପଟ୍ଟା / ଚାଷୀ ପରିଚୟପତ୍ର',
      'ସ୍ୱୀକୃତିପ୍ରାପ୍ତ ଡିଲରଙ୍କ କୋଟେସନ୍',
      'SMAM ସବସିଡି ପଞ୍ଜୀକରଣ ରସିଦ',
    ],
    whereToStart:
      'Check machinery subsidy availability at your Block Agriculture Office under SMAM before purchasing.',
    whereToStartOr:
      'ଯନ୍ତ୍ର କିଣିବା ପୂର୍ବରୁ SMAM ଯୋଜନାରେ ସବସିଡି ପାଇଁ ବ୍ଲକ୍ କୃଷି କାର୍ଯ୍ୟାଳୟରେ ପଞ୍ଜୀକରଣ କରନ୍ତୁ।',
    matchingSchemeNos: [6, 3],
    sampleCalc: {
      setupCost: 160000,
      monthlyCost: 6500,
      monthlySales: 20500,
      subsidyPct: 40,
    },
  },
  {
    id: 'group-organic-millets',
    title: 'Group Organic Spice & Millet Processing',
    titleOr: 'ଦଳଗତ ଜୈବିକ ମସଲା ଓ ମିଲେଟ୍ ପ୍ରକ୍ରିୟାକରଣ',
    tagline: 'Pool landless/SHG members to clean, grind, and pack turmeric, vegetables, or ragi flour.',
    taglineOr: 'SHG ବା JLG ଦଳ ଗଠନ କରି ହଳଦୀ, ପନିପରିବା କିମ୍ବା ମାଣ୍ଡିଆ ଅଟା ସଫା କରି ପ୍ୟାକେଟ୍ ବିକ୍ରି କରନ୍ତୁ।',
    landFit: ['own', 'small', 'landless'],
    budgetFit: ['low', 'medium'],
    interestArea: 'group',
    summary:
      'Even landless workers and women’s SHGs can run a profitable food-processing micro-enterprise by forming a 5-member Joint Liability Group (JLG) or FPO cluster. Cleaning, drying, grinding, and packing ragi flour or organic turmeric adds value and connects directly to Odisha government and retail buyers.',
    summaryOr:
      'ଭୂମିହୀନ ଚାଷୀ କିମ୍ବା ମହିଳା SHG ଦଳ ୫ ଜଣିଆ JLG ଗଠନ କରି ମାଣ୍ଡିଆ ଅଟା, ଜୈବିକ ହଳଦୀ ଓ ଶୁଖିଲା ପନିପରିବା ପ୍ରକ୍ରିୟାକରଣ କରିପାରିବେ। ଏହାଦ୍ୱାରା କଞ୍ଚାମାଲ ଠାରୁ ଅଧିକ ଦର ମିଳେ ଏବଂ ସରକାରୀ ଓ ବଜାର ବିକ୍ରି ସହଜ ହୁଏ।',
    requirements: [
      '5+ member SHG / JLG / farmer cluster with shared bookkeeping',
      'Pulverizer/grinder, solar dryer or clean drying mats, weighing scale, and pouches',
      'Tie-up with local haats, WSHG outlets, or millet procurement centers',
    ],
    requirementsOr: [
      '୫ ବା ଅଧିକ ସଦସ୍ୟଙ୍କ SHG / JLG ଦଳ ଏବଂ ମିଳିତ ଖାତା ହିସାବ',
      'ମସଲା/ଅଟା ମିଲ୍, ସୋଲାର ଡ୍ରାୟର୍ ବା ସଫା ଖରା ଜାଗା, ଓଜନ ତରାଜୁ ଓ ପ୍ୟାକେଟ୍',
      'ସ୍ଥାନୀୟ ହାଟ, ମିଶନ ଶକ୍ତି ଦୋକାନ କିମ୍ବା ମିଲେଟ୍ କ୍ରୟ କେନ୍ଦ୍ର ସହ ସଂଯୋଗ',
    ],
    documents: [
      'Aadhaar & bank passbooks of all group members',
      'JLG / SHG formation resolution',
      'Group loan / PKVY / Shree Anna cluster registration form',
    ],
    documentsOr: [
      'ଦଳର ସମସ୍ତ ସଦସ୍ୟଙ୍କ ଆଧାର ଓ ବ୍ୟାଙ୍କ ପାସବୁକ୍',
      'JLG / SHG ଗଠନ ପ୍ରସ୍ତାବ ପତ୍ର',
      'ଦଳଗତ ଋଣ / PKVY / ଶ୍ରୀ ଅନ୍ନ ପଞ୍ଜୀକରଣ ଫର୍ମ',
    ],
    whereToStart:
      'Meet your GP Krushak Sathi, Mission Shakti coordinator, or Block Agriculture Office for BALARAM, PKVY, and Shree Anna Abhiyan.',
    whereToStartOr:
      'BALARAM, PKVY ଓ ଶ୍ରୀ ଅନ୍ନ ଅଭିଯାନ ପାଇଁ କୃଷକ ସାଥୀ, ମିଶନ ଶକ୍ତି ସଂଯୋଜକ କିମ୍ବା ବ୍ଲକ୍ କୃଷି କାର୍ଯ୍ୟାଳୟରେ ଯୋଗାଯୋଗ କରନ୍ତୁ।',
    matchingSchemeNos: [15, 7, 16],
    sampleCalc: {
      setupCost: 60000,
      monthlyCost: 14000,
      monthlySales: 26000,
      subsidyPct: 25,
    },
  },
];
