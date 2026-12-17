// Featured-image provider for AINOS blogs.
// Primary: Pexels real photos (PEXELS_API_KEY) — premium, contextual imagery.
// Secondary: Unsplash (UNSPLASH_ACCESS_KEY).
// Tertiary: self-hosted Content Studio cover (Python/Pillow, no external API).
// Fallback: Pollinations.ai AI-generated image (flux-realism model, Full HD).

import { studioImageUrl, studioReady } from './content-studio';

const fallbackImage = (topic: string, seed: number, context?: string) => {
  const visualConcept = getVisualConcept(topic, context);
  const prompt = [
    visualConcept,
    'professional editorial photography',
    'shallow depth of field, bokeh background',
    'natural warm lighting, golden hour',
    'clean minimalist composition',
    'high detail, sharp focus, 8K quality',
    'no text, no watermarks, no logos, no people faces',
  ].join(', ');
  const params = new URLSearchParams({
    width: '1920',
    height: '1080',
    model: 'flux-realism',
    enhance: 'true',
    nologo: 'true',
    seed: String(seed),
    negative: 'blurry, low quality, distorted, watermark, text, logo, ugly, deformed, oversaturated, cartoon, anime, illustration, drawing, painting',
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
};

// Words that add no visual meaning — dropped so image search hits the real subject
const STOPWORDS = new Set(['the','a','an','and','or','but','if','for','nor','on','in','of','to','from','by','at','with','about','into','over','after','before','between','under','during','through','how','what','when','where','why','which','who','whom','this','that','these','those','is','are','was','were','be','been','being','do','does','did','will','would','shall','should','may','might','must','can','could','vs','via','your','you','their','they','our','we','my','it','its','as','per','out','up','down','off','again','more','most','best','top','guide','checklist','complete','ultimate','essential','ways','tips']);

// Abstract / non-visual words that produce irrelevant stock photos
const ABSTRACT_WORDS = new Set(['guide','plan','action','strategy','strategies','steps','tips','checklist','complete','ultimate','essential','measure','success','kpi','kpis','metrics','results','zero','build','building','first','regulations','regulation','compliance','must','know','impact','impacts','customer','experience','loyalty','budget','smart','compromise','quality','actually','matter','terms','glossary','client','should','every','psychology','behind','decisions','directly','flawless','events','celebrations','step','day','flawless','what','every','business','latest','trends','expert','cost','saving','discover','execute','corporate','grand','practical','insights','actionable','behind','smart','decisions','agency','agencies','framework','execution','digital','marketing','online','internet','web','website','seo','sem','ppc','social','media','content','brand','branding']);

// Generic title/style words that describe the article rather than its subject.
// Leaving them in the image search phrase ruins relevance — e.g. "How to Style
// a Classic Pencil Skirt…" kept only "Style Classic Pencil" and returned pencils.
const TITLE_FILLER = new Set(['style','styling','styled','classic','contemporary','modern','premium','luxury','ultimate','quick','seasonal','master','art','perfect','right','top','celebrity','inspired','beat','rise','impact','role','choosing','choose','identify','authentic','matching','match','pairing','transition','transitioning','layer','layering','budgeting','spend','save','buying','extend','care','wearing','wear','pair','longevity','revival','history','comfort','statement','subtle','bold','cheat','sheet','check','checkout','platforms','must','have','looks','look','outfit','outfits','every','type','women','womens','women\u2019s',"women's",'fabric','fabrics','blend','blends','breathable','formal','chilly','weather','comparison','versus','between','against','guide','tips','step','steps']);

// Apparel vocabulary — when present the search phrase gets a fashion qualifier
// so stock libraries return people/outfits instead of stray objects.
const APPAREL_RE = /\b(skirt|skirts|dress|dresses|jeans|denim|pants|pant|trousers|trouser|shirt|shirts|tops?|tshirts?|clothing|apparel|fashion|outfit|outfits|workwear|blazer|jacket|footwear|shoes|jewelry|jewellery|accessories|saree|sarees|kurta|kurtas|ethnic|wardrobe|couture)\b/i;
const WOMENS_RE = /\b(women|womens|women\u2019s|women's|ladies|female)\b/i;

// Map abstract topics to concrete visual concepts
const TOPIC_VISUAL_MAP: Record<string, string> = {
  'av': 'professional audio visual equipment with speakers, projector and stage lighting',
  'audio': 'professional sound equipment with speakers and mixing console',
  'jeans': 'premium denim jeans with detailed fabric texture in a fashion studio',
  'fashion': 'curated clothing collection with detailed fabric textures in a fashion studio',
  'marketing': 'modern marketing team brainstorming with charts and graphs on whiteboard',
  'digital': 'person working on laptop with analytics dashboard',
  'agency': 'creative office workspace with design mockups',
  'seo': 'search engine optimization concept with magnifying glass over website',
  'finance': 'financial charts and graphs on tablet',
  'technology': 'modern tech workspace with multiple screens',
  'healthcare': 'doctor using digital tablet in modern clinic',
  'ecommerce': 'online shopping concept with packages and laptop',
  'education': 'student learning with laptop and books',
  'real estate': 'modern architectural building exterior',
  'saas': 'cloud software dashboard on multiple devices',
  'hr': 'professional team collaboration in modern office',
  'legal': 'law books and gavel on wooden desk',
  'crypto': 'digital currency concept with blockchain visualization',
  'ai': 'artificial intelligence concept with neural network visualization',
  'automation': 'robotic arm working in modern factory',
  'design': 'graphic designer working on creative project',
  'photography': 'professional camera with lens on tripod',
  'travel': 'scenic destination with landmark',
  'food': 'beautifully plated gourmet dish',
};

// Concrete, subject-bearing words from a phrase. Stops dropping the real
// subject after three generic words.
function conceptWords(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/[^a-zA-Z0-9]+/)) {
    const w = raw.trim();
    const lower = w.toLowerCase();
    if (w.length <= 2) continue;
    if (STOPWORDS.has(lower) || ABSTRACT_WORDS.has(lower) || TITLE_FILLER.has(lower)) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(w);
  }
  return out;
}

function getVisualConcept(topic: string, context?: string): string {
  const lowerTopic = topic.toLowerCase();
  const lowerContext = (context || '').toLowerCase();

  // Prefer the article's subject before its broader niche. Word boundaries
  // prevent short terms like "ai" from matching unrelated words like "retail".
  for (const text of [lowerTopic, lowerContext]) {
    for (const [keyword, visual] of Object.entries(TOPIC_VISUAL_MAP)) {
      if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) return visual;
    }
  }

  // Extract concrete subject words from the whole title (niche fills in when
  // the title is too abstract to describe a picture on its own).
  const words = conceptWords(topic);
  if (words.length < 2 && context) {
    for (const w of conceptWords(context)) {
      if (!words.some(x => x.toLowerCase() === w.toLowerCase())) words.push(w);
    }
  }
  if (words.length > 0) {
    return `professional ${words.slice(0, 5).join(' ')} concept`;
  }

  return 'professional business concept';
}

// Search phrase for stock libraries: visual concept plus a fashion qualifier
// when the article/site is about apparel.
function buildImageQuery(topic: string, context?: string): string {
  let query = getVisualConcept(topic, context)
    .replace(/\b(professional|concept)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim() || 'business';
  const haystack = `${topic} ${context || ''}`;
  if (APPAREL_RE.test(haystack) && !/\b(fashion|apparel|clothing)\b/i.test(query)) {
    query += WOMENS_RE.test(haystack) ? ' women fashion' : ' fashion';
  }
  return query;
}

// Visual subjects a title is actually about, ordered by visual specificity
// (earlier groups = the primary thing the photo should show). Stock search on
// raw title words returns stray objects ("pencil skirt" → pencils), so the query
// is built from these groups and results are verified against their alt text.
interface SubjectGroup {
  key: string;
  trigger: RegExp;
  synonyms: string[];
  search: string;
}

const SUBJECT_GROUPS: SubjectGroup[] = [
  { key: 'skirt', trigger: /\b(skirts?)\b/i, synonyms: ['skirt', 'skirts'], search: 'skirt' },
  { key: 'denim', trigger: /\b(jeans?|denim)\b/i, synonyms: ['jeans', 'jean', 'denim'], search: 'denim jeans' },
  { key: 'jewelry', trigger: /\b(jewel(le)?ry|necklace|earrings?|rings?|bracelet|pendant)\b/i, synonyms: ['jewelry', 'jewellery', 'necklace', 'earring', 'earrings', 'ring', 'rings', 'bracelet', 'pendant'], search: 'jewelry' },
  { key: 'care', trigger: /\b(care|cleaning|wash|washing|laundry|maintain|ironing|iron)\b/i, synonyms: ['folded', 'folding', 'laundry', 'wardrobe', 'hanger', 'hangers', 'closet', 'stacked', 'stack', 'iron', 'ironing', 'wash', 'washing'], search: 'folded clothes wardrobe' },
  { key: 'leather', trigger: /\b(leather|canvas)\b/i, synonyms: ['leather', 'canvas'], search: 'leather trousers' },
  { key: 'workwear', trigger: /\b(workwear|office|boardroom)\b/i, synonyms: ['workwear', 'office', 'business', 'blazer', 'suit', 'suits', 'manager', 'colleague', 'corporate'], search: 'workwear office' },
  { key: 'outerwear', trigger: /\b(outerwear|layer|layering|chilly|winter|coat|jacket)\b/i, synonyms: ['coat', 'coats', 'jacket', 'jackets', 'outerwear', 'winter', 'scarf', 'trench'], search: 'coat outerwear' },
  { key: 'stretch', trigger: /\b(stretch|stretchy|elastic|flexible)\b/i, synonyms: ['stretch', 'stretching', 'elastic', 'flexible', 'flexibility'], search: 'stretch fabric' },
  { key: 'pattern', trigger: /\b(pattern|patterns|mixing|printed|print)\b/i, synonyms: ['pattern', 'patterns', 'patterned', 'printed', 'striped', 'plaid'], search: 'patterned pants' },
  { key: 'wideleg', trigger: /\b(wide[\s-]?leg|wide|flare|flared|width)\b/i, synonyms: ['wide', 'wide-leg', 'leg', 'legs', 'flared', 'flare'], search: 'wide leg pants' },
  { key: 'fabric', trigger: /\b(fabrics?|textiles?|cloth|blends?|cotton|linen|silk|wool|breathable|couture)\b/i, synonyms: ['fabric', 'fabrics', 'textile', 'cloth', 'cotton', 'linen', 'silk', 'wool'], search: 'fabric texture' },
  { key: 'fit', trigger: /\b(fit|fitting|measure|measurement|body|size)\b/i, synonyms: ['fit', 'fitting', 'tailored', 'tailoring', 'slim', 'fitted'], search: 'slim fit' },
  { key: 'pants', trigger: /\b(pants?|trousers?|trouser|slacks|chinos)\b/i, synonyms: ['pants', 'pant', 'trousers', 'trouser', 'slacks', 'chinos'], search: 'pants trousers' },
  { key: 'color', trigger: /\b(colorways?|colou?rs?|dark|black|blue)\b/i, synonyms: ['color', 'colors', 'colour', 'colours', 'colorful', 'colourful', 'dark', 'black', 'blue', 'navy'], search: 'colorful trousers' },
  { key: 'brand', trigger: /\b(brands?|label|shopping|buying|online|platforms?|store|shop)\b/i, synonyms: ['store', 'shop', 'shopping', 'boutique', 'label', 'brand', 'tags', 'retail'], search: 'jeans store' },
  { key: 'celebrity', trigger: /\b(celebrity|inspired|looks)\b/i, synonyms: ['woman', 'women', 'model', 'fashion', 'style', 'outfit', 'posing', 'pose'], search: 'stylish model' },
];

function getSubjectGroups(topic: string): SubjectGroup[] {
  return SUBJECT_GROUPS.filter((g) => g.trigger.test(topic));
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Relevance score of a photo's alt text against the title's subject groups.
// The primary (first) group is weighted double.
function scoreAlt(alt: string, groups: SubjectGroup[]): number {
  const a = (alt || '').toLowerCase();
  let score = 0;
  groups.forEach((g, idx) => {
    if (g.synonyms.some((s) => new RegExp(`\\b${escapeRe(s)}\\b`, 'i').test(a))) {
      score += idx === 0 ? 2 : 1;
    }
  });
  return score;
}

function buildGroupQuery(topic: string, context?: string): { query: string; groups: SubjectGroup[] } {
  const groups = getSubjectGroups(topic);
  if (!groups.length) return { query: buildImageQuery(topic, context), groups };
  const tokens: string[] = [];
  const seen = new Set<string>();
  for (const g of groups.slice(0, 3)) {
    for (const w of g.search.split(' ')) {
      const lower = w.toLowerCase();
      if (!seen.has(lower)) { seen.add(lower); tokens.push(w); }
    }
  }
  let query = tokens.slice(0, 6).join(' ');
  const haystack = `${topic} ${context || ''}`;
  if (APPAREL_RE.test(haystack)) query += WOMENS_RE.test(haystack) ? ' women fashion' : ' fashion';
  return { query, groups };
}

interface PexelsPhoto {
  alt?: string;
  src?: { large?: string; landscape?: string };
}

// Pexels throttles request bursts with 429 even when the daily quota is fine,
// so back off briefly and retry instead of returning no photos.
async function pexelsSearch(query: string, tries = 3): Promise<PexelsPhoto[]> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=20&orientation=landscape`,
        { headers: { Authorization: key }, signal: AbortSignal.timeout(15_000) }
      );
      if (res.ok) {
        const data: { photos?: PexelsPhoto[] } = await res.json();
        return data.photos || [];
      }
      if (res.status !== 429 || attempt === tries - 1) return [];
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    } catch {
      if (attempt === tries - 1) return [];
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return [];
}

// Prefer photos whose alt text mentions the title's subjects (highest score
// first), rotating from this topic's hash position and skipping photos already
// used by sibling articles so blog cards never repeat.
function pickPexelsUrl(photos: PexelsPhoto[], hash: number, groups: SubjectGroup[], avoid: Set<string>, apparel = false): string | undefined {
  const withUrl = photos.filter((p) => (p.src?.landscape || p.src?.large) && !isUnsuitableAlt(p.alt || '', apparel));
  if (groups.length) {
    const scored = withUrl
      .map((p) => ({ p, score: scoreAlt(p.alt || '', groups) }))
      .filter((s) => s.score > 0);
    if (scored.length) {
      const max = Math.max(...scored.map((s) => s.score));
      for (let min = max; min >= 1; min--) {
        const pool = scored.filter((s) => s.score === min);
        for (let i = 0; i < pool.length; i++) {
          const c = pool[(hash + i) % pool.length];
          // landscape is a 1200x627 crop — the exact blog card / OG ratio
          const url = c.p.src?.landscape || c.p.src?.large;
          if (url && !avoid.has(url)) return url;
        }
      }
    }
  }
  for (let i = 0; i < withUrl.length; i++) {
    const c = withUrl[(hash + i) % withUrl.length];
    const url = c.src?.landscape || c.src?.large;
    if (url && !avoid.has(url)) return url;
  }
  return undefined;
}

// Product still-life imagery for apparel: stock searches on garment titles
// returned faceless body crops (waist with a measuring tape, torso-only
// mannequins), which look cheap on a client's blog cards. Prefer clean
// flat-lay / folded / hanger catalogue shots and reject those alt patterns.
interface GarmentSubject {
  noun: string;
  synonyms: string[];
  generic?: boolean;
}

const GARMENT_SUBJECTS: Array<GarmentSubject & { re: RegExp }> = [
  { re: /\b(jeans?|denim)\b/i, noun: 'jeans', synonyms: ['jeans', 'jean', 'denim'] },
  { re: /\b(trousers?|pants?|slacks|chinos)\b/i, noun: 'pants', synonyms: ['pants', 'pant', 'trousers', 'trouser', 'slacks', 'chinos'] },
  { re: /\b(skirts?)\b/i, noun: 'skirt', synonyms: ['skirt', 'skirts'] },
  { re: /\b(dress(es)?|gown|frock)\b/i, noun: 'dress', synonyms: ['dress', 'dresses', 'gown', 'frock'] },
  { re: /\b(blazers?|jackets?|coats?|trench)\b/i, noun: 'jacket', synonyms: ['jacket', 'jackets', 'blazer', 'blazers', 'coat', 'coats', 'trench'] },
  { re: /\b(shirts?|blouses?|t-?shirts?|tshirts?|tops?|tunics?)\b/i, noun: 'shirt', synonyms: ['shirt', 'shirts', 'blouse', 'blouses', 't-shirt', 'tshirt', 'top', 'tops', 'tunic', 'tunics'] },
  { re: /\b(kurtas?|kurtis?)\b/i, noun: 'kurta', synonyms: ['kurta', 'kurtas', 'kurti', 'kurtis'] },
  { re: /\b(sarees?|saris?)\b/i, noun: 'saree', synonyms: ['saree', 'sarees', 'sari', 'saris'] },
  { re: /\b(shoes?|footwear|sneakers?|boots?|heels?|sandals?|loafers?)\b/i, noun: 'shoes', synonyms: ['shoes', 'shoe', 'footwear', 'sneakers', 'boots', 'heels', 'sandals', 'loafers'] },
  { re: /\b(jewel(le)?ry|necklace|earrings?|bracelets?|pendants?)\b/i, noun: 'jewelry', synonyms: ['jewelry', 'jewellery', 'necklace', 'earrings', 'ring', 'bracelet', 'pendant'] },
];

const GENERIC_GARMENT: GarmentSubject = {
  noun: 'clothes',
  synonyms: ['clothes', 'clothing', 'apparel', 'garment', 'garments', 'outfit', 'outfits', 'wardrobe'],
  generic: true,
};

function detectGarmentSubject(topic: string, context?: string): GarmentSubject | undefined {
  for (const text of [topic, context || '']) {
    if (!text) continue;
    const hit = GARMENT_SUBJECTS.find((s) => s.re.test(text));
    if (hit) return { noun: hit.noun, synonyms: hit.synonyms };
  }
  if (APPAREL_RE.test(`${topic} ${context || ''}`)) return GENERIC_GARMENT;
  return undefined;
}

const MEASURE_ALT_RE = /\b(measur(e|es|ed|ing|ement|ements)|tape|weight|diet|calorie|calories|obesity|slimming|centimet(er|re)s?|inch(es)?|ruler)\b/i;
const GARMENT_LEG_PHRASE_RE = /\b(wide|straight|slim|skinny|flared|flare|tapered|boot[\s-]?cut|bootleg|loose|relaxed|baggy|cropped|capri|ankle)[\s-]?leg\w*|\bleg[\s-]?warmers?|\bleggings?\b|\bankle[\s-]?length\b|\bbodycon\b/gi;
const BODY_PART_ALT_RE = /\b(waist|waistline|belly|stomach|torso|hips?|thighs?|butt|buttocks|chest|feet|foot|toes?|armpits?|legs?|knees?|calves|calf|abdomen|midriff|skin|navel|hands?|fingers?|wrists?|arms?|elbows?)\b/i;
// Product shots only: a person in frame, or laundry drying on a line, is not the
// catalogue look we want on a client's blog card.
const PEOPLE_ALT_RE = /\b(woman|women|man|men|person|people|girl|girls|boy|boys|model|models|portrait|posing|pose|faceless)\b/i;
const LAUNDRY_ALT_RE = /\b(drying|dry|clothesline|clothes line|rope|wire|abstract|washing line)\b/i;
// Blurry macro shots and garments photographed in a garden/street read as
// amateur on a blog card, so they are skipped for product picks.
const WEAK_SHOT_ALT_RE = /\b(blurred|blur|bokeh|out of focus|motion|garden|outdoor|outdoors|park|street|tree|trees|plants|grass|field|farm|beach|patio|balcony)\b/i;

function isUnsuitableAlt(alt: string, apparel: boolean): boolean {
  if (!alt) return false;
  if (MEASURE_ALT_RE.test(alt)) return true;
  if (!apparel) return false;
  return BODY_PART_ALT_RE.test(alt.replace(GARMENT_LEG_PHRASE_RE, ' '));
}

function isNotProductShot(alt: string): boolean {
  return !alt || PEOPLE_ALT_RE.test(alt) || LAUNDRY_ALT_RE.test(alt) || WEAK_SHOT_ALT_RE.test(alt);
}

const PRODUCT_STYLE_CUES: RegExp[] = [
  /\bflat[\s-]?lay\b/i,
  /\bfold(ed|ing|s)?\b/i,
  /\bhangers?\b/i,
  /\bhang(ing|s)?\b/i,
  /\bstack(ed|s)?\b/i,
  /\bstill[\s-]?life\b/i,
  /\bproduct\b/i,
  /\b(on|over) (a |the )?(wooden |white |light |marble |linen |beige |grey |gray )?(table|bed|floor|surface|background|shelf|rack|plinth)\b/i,
  /\b(white|plain|neutral|minimal|minimalist|beige|pastel|wooden) (background|backdrop|wall)\b/i,
  /\bminimal(ist)?\b/i,
  /\b(wardrobe|closet|drawer|storage)\b/i,
  /\b(overhead|top[\s-]?view|from above)\b/i,
  /\b(knolling|neatly|arranged|displayed)\b/i,
];

function productStyleScore(alt: string): number {
  let score = 0;
  for (const re of PRODUCT_STYLE_CUES) if (re.test(alt)) score++;
  return score;
}

function matchesAny(alt: string, synonyms: string[]): boolean {
  const a = alt.toLowerCase();
  return synonyms.some((s) => new RegExp(`\\b${escapeRe(s.toLowerCase())}\\b`, 'i').test(a));
}

function productQueries(subject: GarmentSubject): string[] {
  // Only queries that return real catalogue shots, best-looking first: flat
  // lays, folded stacks, then hanger/rack displays. "<garment> still life"
  // mostly returns people photos.
  return subject.generic
    ? ['folded clothes flat lay', 'folded clothes', 'clothes on hanger']
    : [`${subject.noun} flat lay`, `folded ${subject.noun}`, `${subject.noun} on hanger`];
}

function pickProductUrl(photos: PexelsPhoto[], hash: number, subject: GarmentSubject, avoid: Set<string>): string | undefined {
  const scored: Array<{ url: string; score: number }> = [];
  for (const p of photos) {
    const url = p.src?.landscape || p.src?.large;
    if (!url) continue;
    const alt = p.alt || '';
    if (isUnsuitableAlt(alt, true) || isNotProductShot(alt)) continue;
    const style = productStyleScore(alt);
    if (style <= 0) continue;
    const subj = matchesAny(alt, subject.synonyms);
    if (!subject.generic && !subj) continue;
    scored.push({ url, score: (subj ? 2 : 0) + style });
  }
  if (!scored.length) return undefined;
  const max = Math.max(...scored.map((s) => s.score));
  for (let min = max; min >= 1; min--) {
    const pool = scored.filter((s) => s.score === min);
    for (let i = 0; i < pool.length; i++) {
      const pick = pool[(hash + i) % pool.length];
      if (!avoid.has(pick.url)) return pick.url;
    }
  }
  return undefined;
}

export async function getBlogImage(topic: string, context?: string, avoidUrls: string[] = []): Promise<string> {
  // Search on a clean phrase built from the title's visual subjects (or its
  // niche via TOPIC_VISUAL_MAP). The old approach dumped the entire niche
  // string + title word-fragments into the query — e.g. "Premium Real Estate and
  // Commercial Deep Enclave in Mumbai luxury apartments" — which made Pexels
  // return generic Mumbai slum/skyline aerials instead of the actual subject.
  const { query, groups } = buildGroupQuery(topic, context);
  // Stable per-topic hash so every blog gets its OWN photo (Date-based seeds
  // made blogs created in the same loop pick the identical image)
  let hash = 7;
  for (const ch of topic) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const seed = hash % 100000;

  const avoid = new Set(avoidUrls);
  const apparel = APPAREL_RE.test(`${topic} ${context || ''}`);
  const subject = detectGarmentSubject(topic, context);
  const productQs = subject ? productQueries(subject) : [];

  // 1) Pexels — real high-quality photos. Apparel posts get product still-life
  // searches first, then fall back to the subject-group search.
  if (process.env.PEXELS_API_KEY) {
    for (const q of productQs) {
      const photos = await pexelsSearch(q);
      if (!photos.length || !subject) continue;
      const pick = pickProductUrl(photos, hash, subject, avoid);
      if (pick) return pick;
    }
    const photos = await pexelsSearch(query);
    if (photos.length) {
      const pickUrl = pickPexelsUrl(photos, hash, groups, avoid, apparel);
      if (pickUrl) return pickUrl;
    }
  }

  // 2) Unsplash — real high-quality photos
  if (process.env.UNSPLASH_ACCESS_KEY) {
    try {
      const unsplashQuery = productQs[0] || query;
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(unsplashQuery)}&per_page=20&orientation=landscape`,
        { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` }, signal: AbortSignal.timeout(15_000) }
      );
      if (res.ok) {
        const data: { results?: Array<{ urls?: { regular?: string } }> } = await res.json();
        const results = data.results || [];
        if (results.length) {
          const pick = results[hash % results.length];
          const url = pick.urls?.regular;
          if (url) return url;
        }
      }
    } catch { /* fall through to next provider */ }
  }

  // 3) Local Content Studio cover (self-hosted Python + Pillow, no external API)
  if (await studioReady()) return studioImageUrl(topic, seed);

  // 4) Pollinations generated image (no key required)
  return fallbackImage(topic, seed, context);
}

// Studio covers are served by this app's own route. Verification runs against
// loopback so the check never depends on public DNS / hairpin NAT.
function localCheckUrl(url: string): string {
  const local = `http://127.0.0.1:${process.env.PORT || 3000}`;
  if (url.startsWith('/')) return `${local}${url}`;
  const appBase = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  if (appBase && url.startsWith(`${appBase}/api/content-image`)) {
    return `${local}${url.slice(appBase.length)}`;
  }
  return url;
}

// True when the URL actually serves a real image (not an error page/JSON).
async function imageLoads(url: string, timeoutMs: number): Promise<boolean> {
  try {
    const res = await fetch(localCheckUrl(url), { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok || !(res.headers.get('content-type') || '').startsWith('image/')) return false;
    const buf = await res.arrayBuffer();
    return buf.byteLength > 8_000;
  } catch {
    return false;
  }
}

// Verify the image before publishing. Providers may become unavailable later,
// so the widget also handles loading errors. Retry generated images once.
export async function getVerifiedBlogImage(topic: string, context?: string, avoidUrls: string[] = []): Promise<string> {
  const first = await getBlogImage(topic, context, avoidUrls);
  if (await imageLoads(first, 60_000)) return first;
  const retry = first.includes('image.pollinations.ai')
    ? first.replace(/seed=(\d+)/, (_, s) => `seed=${(Number(s) + 7919) % 100000}`)
    : fallbackImage(topic, Date.now() % 100000, context);
  if (await imageLoads(retry, 60_000)) return retry;
  throw new Error('Featured image unavailable — retry generation later');
}

// Strip ALL inline images from blog content.
// Only ONE featured image per blog (on the card) — no images inside content.
export async function replaceContentImages(
  content: string,
  topic: string,
  context?: string
): Promise<string> {
  if (!content) return content;

  // Remove ALL markdown images: ![alt](url)
  let cleaned = content.replace(/!\[[^\]]*\]\([^)]+\)\n?/g, '');

  // Remove ALL HTML img tags: <img ... />
  cleaned = cleaned.replace(/<img[^>]*>\n?/gi, '');

  return cleaned;
}
