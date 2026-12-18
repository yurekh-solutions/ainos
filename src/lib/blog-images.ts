// Featured-image provider for AINOS blogs.
// Primary: Pexels real photos (PEXELS_API_KEY) — premium, contextual imagery.
// Secondary: Unsplash (UNSPLASH_ACCESS_KEY).
// There is no AI-generated stand-in: free generation services answer a burst of
// card requests with a "quota reached" placeholder picture, which looks broken on
// a client's blog. When no relevant stock photo exists the article goes out
// without one.
import { analyzeMedia } from '@/lib/ai-provider';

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
  src?: { large2x?: string; large?: string; landscape?: string };
}

function parsePexelsImage(src: string): { id: string; url: URL } | undefined {
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.host !== 'images.pexels.com') return undefined;
    const id = /^\/photos\/(\d+)\/[^/]+$/.exec(url.pathname)?.[1];
    if (id) return { id, url };
  } catch {
    // Local and relative image paths are not Pexels URLs.
  }
}

// Pexels landscape URLs stored by earlier jobs have a CDN crop. Ask for a
// proportional resize of the same photo without rewriting stored posts.
export function fullBlogImageUrl(src: string): string {
  const url = parsePexelsImage(src)?.url;
  if (!url || url.searchParams.get('fit') !== 'crop') return src;
  url.search = 'auto=compress&cs=tinysrgb&w=1280';
  return url.href;
}

function imageKey(src: string): string {
  const id = parsePexelsImage(src)?.id;
  return id ? `pexels:${id}` : src;
}

function pexelsImageUrl(photo: PexelsPhoto): string | undefined {
  const src = photo.src?.large2x || photo.src?.large || photo.src?.landscape;
  return src && fullBlogImageUrl(src);
}

// A batch of schedules asks the same questions thirty times over, and Pexels
// answers that burst with 429s even while the quota is healthy. Repeats are
// served from a short-lived cache, so one search feeds every topic that shares
// the query and a whole month of blogs costs a handful of requests.
const pexelsCache = new Map<string, { at: number; photos: PexelsPhoto[] }>();
const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;
const SEARCH_CACHE_MAX = 24;

function remember<T>(store: Map<string, { at: number } & T>, key: string, value: T) {
  if (store.size >= SEARCH_CACHE_MAX) store.delete(store.keys().next().value as string);
  store.set(key, { at: Date.now(), ...value });
}

// Pexels throttles request bursts with 429 even when the quota is fine, so keep
// a gap between searches, widen it after a throttle and retry instead of
// returning no photos.
let lastPexelsAt = 0;
let pexelsGapMs = 400;
const PEXELS_MAX_GAP_MS = 2_000;

async function pexelsSearch(query: string, tries = 3, page = 1, perPage = 20): Promise<PexelsPhoto[]> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  const cacheKey = `${query.toLowerCase()}|${page}|${perPage}`;
  const cached = pexelsCache.get(cacheKey);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_TTL_MS) return cached.photos;
  for (let attempt = 0; attempt < tries; attempt++) {
    const gap = lastPexelsAt + pexelsGapMs - Date.now();
    if (gap > 0) await new Promise((r) => setTimeout(r, gap));
    lastPexelsAt = Date.now();
    try {
      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&orientation=landscape`,
        { headers: { Authorization: key }, signal: AbortSignal.timeout(15_000) }
      );
      if (res.ok) {
        const data: { photos?: PexelsPhoto[] } = await res.json();
        const photos = data.photos || [];
        // Only a search that returned photos is cached — a throttle must stay
        // retryable on the next topic instead of being remembered as empty.
        if (photos.length) remember(pexelsCache, cacheKey, { photos });
        return photos;
      }
      if (res.status !== 429 || attempt === tries - 1) return [];
      // A throttle means the gap was too tight — widen it for the rest of the run.
      pexelsGapMs = Math.min(pexelsGapMs * 2, PEXELS_MAX_GAP_MS);
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    } catch {
      if (attempt === tries - 1) return [];
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return [];
}

interface UnsplashPhoto {
  urls?: { regular?: string };
  alt_description?: string | null;
  description?: string | null;
}

// Unsplash's free tier allows 50 searches an hour, so it is the backup pool and
// every query is asked at most once per run.
const unsplashCache = new Map<string, { at: number; results: UnsplashPhoto[] }>();
let lastUnsplashAt = 0;
const UNSPLASH_MIN_GAP_MS = 1_200;

async function unsplashSearch(query: string, perPage = 30, page = 1): Promise<UnsplashPhoto[]> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return [];
  const cacheKey = `${query.toLowerCase()}|${perPage}|${page}`;
  const cached = unsplashCache.get(cacheKey);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_TTL_MS) return cached.results;
  const gap = lastUnsplashAt + UNSPLASH_MIN_GAP_MS - Date.now();
  if (gap > 0) await new Promise((r) => setTimeout(r, gap));
  lastUnsplashAt = Date.now();
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${key}` }, signal: AbortSignal.timeout(15_000) }
    );
    if (!res.ok) return [];
    const data: { results?: UnsplashPhoto[] } = await res.json();
    const results = data.results || [];
    if (results.length) remember(unsplashCache, cacheKey, { results });
    return results;
  } catch {
    return [];
  }
}

// Prefer photos whose alt text mentions the title's subjects (highest score
// first), rotating from this topic's hash position and skipping photos already
// used by sibling articles so blog cards never repeat.
function pickPexelsUrl(photos: PexelsPhoto[], hash: number, groups: SubjectGroup[], avoid: Set<string>, apparel = false, subjects: GarmentSubject[] = [], allowWorn = false, requireGarment = true): string | undefined {
  // Catalogue searches stay on product still-life shots — a legs crop or a
  // shopper in a store is exactly what clients complained about. The article's
  // own photo brief may use a worn-garment scene instead (allowWorn), and the
  // vision gate confirms the final photo matches the article.
  const withUrl = photos.filter((p) => {
    const alt = p.alt || '';
    if (!pexelsImageUrl(p)) return false;
    if (isUnsuitableAlt(alt, apparel, allowWorn)) return false;
    if (!apparel) return true;
    if (isOffTopicAlt(alt, subjects, allowWorn)) return false;
    if (!requireGarment) return true;
    // Relevance floor: the photo has to name a garment the article is actually
    // about. A shirt on a hanger is not a trousers article, and neither is a
    // tidy stack of T-shirts.
    return subjects.length
      ? subjects.some((s) => matchesAny(alt, s.synonyms))
      : matchesAny(alt, GENERIC_GARMENT.synonyms);
  });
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
          const url = pexelsImageUrl(c.p);
          if (url && !avoid.has(imageKey(url))) return url;
        }
      }
    }
  }
  for (let i = 0; i < withUrl.length; i++) {
    const c = withUrl[(hash + i) % withUrl.length];
    const url = pexelsImageUrl(c);
    if (url && !avoid.has(imageKey(url))) return url;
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

// "Top 10 …" / "Top five …" is a ranking word, not a garment — without this the
// title "Top 10 Trending Pant Colorways" is read as an article about tops.
const RANKING_TOP_RE = /\btop\s+(\d+|ten|five|three|seven|twenty|best|reasons|ways|tips|trends|mistakes)\b/gi;

// Every garment the article names, primary first. "Primary" is the one that
// appears earliest in the title, so a "pencil skirt with contemporary trousers"
// post looks for a skirt before it settles for trousers.
function detectGarmentSubjects(topic: string, context?: string, content?: string): GarmentSubject[] {
  const hits: Array<{ subject: GarmentSubject; pos: number }> = [];
  [topic, context || '', content || ''].forEach((text, source) => {
    if (!text) return;
    const cleaned = text.replace(RANKING_TOP_RE, ' ');
    for (const s of GARMENT_SUBJECTS) {
      const match = s.re.exec(cleaned);
      if (match) hits.push({ subject: { noun: s.noun, synonyms: s.synonyms }, pos: source * 100_000 + (match.index || 0) });
    }
  });
  hits.sort((a, b) => a.pos - b.pos);
  const out: GarmentSubject[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    if (seen.has(h.subject.noun)) continue;
    seen.add(h.subject.noun);
    out.push(h.subject);
  }
  if (!out.length && APPAREL_RE.test(`${topic} ${context || ''} ${content || ''}`)) out.push(GENERIC_GARMENT);
  return out;
}

// What the article is actually about beyond the garment: a wide-leg cut, a linen
// fabric, a formal setting, a dark colourway. These drive both the search phrase
// and the alt-text bonus, so a "wide-leg pants" post does not get a generic
// skinny-jeans flat lay.
interface ContentAttribute {
  key: string;
  re: RegExp;
  /** Extra words for the stock search phrase. */
  search: string;
  /** Alt-text words that prove the photo shows this attribute. */
  words: string[];
}

const CONTENT_ATTRIBUTES: ContentAttribute[] = [
  { key: 'wideleg', re: /\b(wide[\s-]?leg|flared?|palazzo)\b/i, search: 'wide leg', words: ['wide', 'wide-leg', 'wide leg', 'flared', 'flare', 'palazzo'] },
  { key: 'slim', re: /\b(slim[\s-]?fit|skinny|tapered|straight[\s-]?leg)\b/i, search: 'slim fit', words: ['slim', 'skinny', 'tapered', 'straight'] },
  { key: 'highwaist', re: /\bhigh[\s-]?waist(ed)?\b/i, search: 'high waisted', words: ['high waist', 'high-waist', 'high waisted', 'high-waisted'] },
  { key: 'fabric', re: /\b(linen|cotton|silk|wool|leather|canvas|denim|blends?|breathable|stretch)\b/i, search: 'linen', words: ['linen', 'cotton', 'silk', 'wool', 'leather', 'canvas', 'denim', 'stretch'] },
  { key: 'formal', re: /\b(formal|office|workwear|boardroom|corporate)\b/i, search: 'formal', words: ['formal', 'office', 'workwear', 'business'] },
  { key: 'dark', re: /\b(dark|black|navy|indigo|charcoal)\b/i, search: 'dark', words: ['dark', 'black', 'navy', 'indigo', 'charcoal'] },
  { key: 'colour', re: /\b(colou?rways?|colou?rs?|pastel|beige|cream)\b/i, search: 'colorful', words: ['colorful', 'colourful', 'color', 'colour', 'pastel', 'beige', 'cream'] },
  { key: 'pattern', re: /\b(patterns?|printed|prints?|plaid|stripes?|striped|checks?)\b/i, search: 'patterned', words: ['pattern', 'patterned', 'printed', 'plaid', 'striped', 'stripes', 'check'] },
  { key: 'ethnic', re: /\b(ethnic|festive|traditional)\b/i, search: 'ethnic', words: ['ethnic', 'festive', 'traditional'] },
];

function detectAttributes(text: string): ContentAttribute[] {
  // Ordered by where the article first mentions them, so "Dark-Colored Jeans"
  // treats the colourway as the attribute that matters most.
  return CONTENT_ATTRIBUTES
    .map((a) => ({ a, pos: a.re.exec(text)?.index ?? Number.MAX_SAFE_INTEGER }))
    .filter((h) => h.pos !== Number.MAX_SAFE_INTEGER)
    .sort((x, y) => x.pos - y.pos)
    .map((h) => h.a);
}

const MEASURE_ALT_RE = /\b(measur(e|es|ed|ing|ement|ements)|tape|weight|diet|calorie|calories|obesity|slimming|centimet(er|re)s?|inch(es)?|ruler)\b/i;
const GARMENT_LEG_PHRASE_RE = /\b(wide|straight|slim|skinny|flared|flare|tapered|boot[\s-]?cut|bootleg|loose|relaxed|baggy|cropped|capri|ankle)[\s-]?leg\w*|\bleg[\s-]?warmers?|\bleggings?\b|\bankle[\s-]?length\b|\bbodycon\b/gi;
const BODY_PART_ALT_RE = /\b(waist|waistline|belly|stomach|torso|hips?|thighs?|butt|buttocks|chest|feet|foot|toes?|armpits?|legs?|knees?|calves|calf|abdomen|midriff|skin|navel|hands?|fingers?|wrists?|arms?|elbows?)\b/i;
// Product shots only: a person in frame, or laundry drying on a line, is not the
// catalogue look we want on a client's blog card.
const PEOPLE_ALT_RE = /\b(woman|women|man|men|person|people|adult|adults|group|groups|crowd|couple|friends|family|child|children|kid|kids|baby|babies|toddler|lady|ladies|gentleman|gentlemen|guy|guys|individual|individuals|girl|girls|boy|boys|model|models|portrait|posing|pose|faceless|wearing|wears|worn|standing|walking|sitting|smiling|shopper|shoppers|browsing|customer|customers)\b/i;
const LAUNDRY_ALT_RE = /\b(drying|dry|clothesline|clothes line|rope|wire|abstract|washing line)\b/i;
// Blurry macro shots read as amateur on any card, in any tier.
const BLUR_ALT_RE = /\b(blurred|blur|bokeh|out of focus|motion)\b/i;
// A garment laid out in a garden or on a street looks like a snapshot, not a
// catalogue page — but an outfit photographed there is standard fashion imagery,
// so only the still-life tier applies this.
const SCENERY_ALT_RE = /\b(garden|outdoor|outdoors|park|street|tree|trees|plants|grass|field|farm|beach|patio|balcony)\b/i;
// Workshop and second-hand settings are not a client's catalogue either — a
// pair of weathered work pants on a pipe in a derelict room is a real photo of
// trousers, but it is the wrong photo for a premium womenswear blog.
const GRIMY_ALT_RE = /\b(weathered|dirty|dusty|grimy|stained|ragged|torn|ripped|industrial|factory|workshop|abandoned|ruined|derelict|peeling|rusty|rust|rubble|thrift|second[\s-]?hand|mannequin|sewing|scissors|tailor|tailoring)\b/i;

// The client complaint was about frames that ARE a body part: a waist with a
// measuring tape, a torso, bare feet. A full outfit photo mentions legs and a
// waist in passing, so the worn-garment tier only rejects these crop signals.
const BODY_CROP_ALT_RE = /\b(close[\s-]?up|closeup|crop|cropped|back view|rear view|from behind|zoom|detail|details|belly|butt|buttocks|thighs?|calves?|knees?|navel|armpits?|toes|feet|midriff|waistband|waistline)\b/i;

function isUnsuitableAlt(alt: string, apparel: boolean, allowWorn = false): boolean {
  if (!alt) return false;
  if (MEASURE_ALT_RE.test(alt)) return true;
  if (!apparel) return false;
  const stripped = alt.replace(GARMENT_LEG_PHRASE_RE, ' ');
  return allowWorn ? BODY_CROP_ALT_RE.test(stripped) : BODY_PART_ALT_RE.test(stripped);
}

// allowPeople: an on-model shot is acceptable when the catalogue pool has run out
// (see the tiered search in getBlogImage). Everything else in the frame still has
// to be right.
function isNotProductShot(alt: string, allowPeople = false): boolean {
  if (!alt) return true;
  if (BLUR_ALT_RE.test(alt) || LAUNDRY_ALT_RE.test(alt) || GRIMY_ALT_RE.test(alt)) return true;
  return !allowPeople && (PEOPLE_ALT_RE.test(alt) || SCENERY_ALT_RE.test(alt));
}

// A third-party logo on a client's blog card is worse than no photo, and a
// "flat lay" that is really a handbag, a skull ornament or a pair of shoes does
// not illustrate a trousers article.
const BRAND_ALT_RE = /\b(logo|logos|branded|trademark|brand name)\b/i;
const FOREIGN_OBJECT_ALT_RE = /\b(bags?|backpack|purse|handbag|skull|bone|shoes?|sneakers?|boots?|heels?|sandals?|jewel(le)?ry|necklace|earrings?|bracelet|watch|phones?|smartphone|laptop|computer|books?|magazine|newspaper|coffee|cup|mug|flowers?|plants?|food|plate|guitar|camera|cars?|bicycle|bike|sunglasses|glasses|eyeglasses|spectacles|hat|hats|cap|perfume|cosmetics|makeup|comb|socks?|scarf|belt)\b/i;

function hasForeignObject(alt: string, subjects: GarmentSubject[] = []): boolean {
  // Every stray object counts, not just the first one the regex happens to hit —
  // "jewelry next to a magazine" is still a magazine on the card.
  const hits = alt.match(new RegExp(FOREIGN_OBJECT_ALT_RE.source, 'gi')) || [];
  if (!hits.length) return false;
  if (!subjects.length) return true;
  return hits.some((hit) => {
    const word = hit.toLowerCase();
    return !subjects.some((s) => s.synonyms.some((syn) => syn.toLowerCase() === word));
  });
}

function isOffTopicAlt(alt: string, subjects: GarmentSubject[] = [], allowPeople = false): boolean {
  return isNotProductShot(alt, allowPeople) || BRAND_ALT_RE.test(alt) || hasForeignObject(alt, subjects);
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

const STRONG_PRODUCT_ALT_RE = /\b(flat[\s-]?lays?|folded|folding|hangers?|stacked|still[\s-]?life|knolling|top[\s-]?view|overhead|from above|product (photo|shot|photography|image)|neatly (arranged|displayed|folded|stacked)|(white|plain|neutral|minimal|minimalist|beige|pastel) (background|backdrop))\b/i;

function productStyleScore(alt: string): number {
  let score = 0;
  for (const re of PRODUCT_STYLE_CUES) if (re.test(alt)) score++;
  return score;
}

function matchesAny(alt: string, synonyms: string[]): boolean {
  const a = alt.toLowerCase();
  return synonyms.some((s) => new RegExp(`\\b${escapeRe(s.toLowerCase())}\\b`, 'i').test(a));
}

function productQueries(subject: GarmentSubject, attribute?: ContentAttribute): Array<{ query: string; strictWords: string[] }> {
  // Only queries that return real catalogue shots: flat lays, hanger/rack
  // displays and folded stacks. "<garment> still life" and a bare "<garment>"
  // search are mostly people wearing it. The folded stack runs last — it only
  // costs a request when the first two came back without a usable photo.
  const noun = subject.noun;
  const base = (subject.generic
    ? ['folded clothes flat lay', 'clothes on hanger']
    : [`${noun} flat lay`, `${noun} on hanger`, `folded ${noun}`]
  ).map((query) => ({ query, strictWords: [] as string[] }));
  if (!attribute || subject.generic) return base;
  // The article's own cut / fabric / colourway goes first, and those results
  // must actually show it — "dark jeans" must not settle for a light-blue pair.
  return [{ query: `${attribute.search} ${noun} flat lay`, strictWords: attribute.words }, ...base];
}

function pickProductUrl(
  photos: PexelsPhoto[],
  hash: number,
  subject: GarmentSubject,
  avoid: Set<string>,
  attributeWords: string[] = [],
  strictWords: string[] = [],
  allowWorn = false
): string | undefined {
  const scored: Array<{ url: string; score: number }> = [];
  for (const p of photos) {
    const url = pexelsImageUrl(p);
    if (!url || avoid.has(imageKey(url))) continue;
    const alt = p.alt || '';
    if (isUnsuitableAlt(alt, true, allowWorn) || isOffTopicAlt(alt, [subject], allowWorn)) continue;
    const style = productStyleScore(alt);
    // Tier 1 wants a catalogue frame; tier 2 accepts the garment worn, but still
    // ranks a flat lay above an outfit shot.
    if (!allowWorn && style <= 0) continue;
    const subj = matchesAny(alt, subject.synonyms);
    if (!subject.generic && !subj) continue;
    const lowerAlt = alt.toLowerCase();
    // An attribute-qualified search only accepts photos that actually show the
    // attribute — "dark jeans" must not settle for a light-blue pair.
    if (strictWords.length && !strictWords.some((w) => new RegExp(`\\b${escapeRe(w.toLowerCase())}\\b`, 'i').test(lowerAlt))) continue;
    const attrHits = attributeWords.filter((w) => new RegExp(`\\b${escapeRe(w.toLowerCase())}\\b`, 'i').test(lowerAlt)).length;
    const score = (subj ? 2 : 0) + style + Math.min(attrHits, 3) * 2;
    if (score > 0) scored.push({ url, score });
  }
  if (!scored.length) return undefined;
  const max = Math.max(...scored.map((s) => s.score));
  const best = scored.filter((s) => s.score === max);
  return best[hash % best.length].url;
}

export interface BlogImageOptions {
  /** Concrete photo-search phrase written by the article model for this post. */
  imageQuery?: string;
}

export async function getBlogImage(topic: string, context?: string, avoidUrls: string[] = [], content?: string, options?: BlogImageOptions): Promise<string> {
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
  const avoid = new Set(avoidUrls.map(imageKey));
  const apparel = APPAREL_RE.test(`${topic} ${context || ''} ${content || ''}`);
  const subjects = detectGarmentSubjects(topic, context, content);
  const attrs = detectAttributes(`${topic} ${content || ''}`);
  const attributeWords = attrs.flatMap((a) => a.words);
  // The primary garment drives the catalogue search; any other garment named in
  // the title is still accepted by the relevance floor below.
  const productSearches = subjects.length ? productQueries(subjects[0], attrs[0]) : [];
  // The photo brief the article model wrote (it knows the finished article) is
  // searched first so every post gets its own dynamic, on-topic photo; the
  // keyword-derived phrase is the fallback.
  const hint = (options?.imageQuery || '').replace(/[^a-zA-Z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  const generalQueries = hint && hint.toLowerCase() !== query.toLowerCase() ? [hint, query] : [query];

  // 1) Pexels — real high-quality photos. The article's own photo brief runs
  // first (dynamic per-blog image, may show a person wearing the garment);
  // apparel then falls back to catalogue still-life searches and the
  // subject-group search.
  if (process.env.PEXELS_API_KEY) {
    if (hint && hint.toLowerCase() !== query.toLowerCase()) {
      const briefPhotos = await pexelsSearch(hint, 3, 1, 40);
      if (briefPhotos.length) {
        const pickUrl = pickPexelsUrl(briefPhotos, hash, groups, avoid, apparel, subjects, true)
          || pickPexelsUrl(briefPhotos, hash, groups, avoid, apparel, subjects, true, false);
        if (pickUrl) return pickUrl;
      }
    }
    for (const { query: q, strictWords } of productSearches) {
      const photos = await pexelsSearch(q, 3, 1, 80);
      if (!photos.length) continue;
      const pick = pickProductUrl(photos, hash, subjects[0], avoid, attributeWords, strictWords);
      if (pick) return pick;
    }
    // Pexels is a lifestyle library, not a product catalogue: for most garments
    // only a handful of true flat-lay shots exist, and a site with a month of
    // blogs uses them immediately. Rather than ship a blank card, accept the
    // garment being worn — the alt still has to name it, and body-part crops,
    // measuring tapes, laundry, blurry macros, brand logos and stray accessories
    // remain rejected. Outfit photography is plentiful, so this tier also walks the
    // following result pages (a few more requests per topic, each cached).
    for (const { query: q, strictWords } of productSearches) {
      for (let page = 1; page <= 3; page++) {
        const photos = await pexelsSearch(q, 3, page, 80);
        if (!photos.length) break;
        const pick = pickProductUrl(photos, hash, subjects[0], avoid, attributeWords, strictWords, true);
        if (pick) return pick;
      }
    }
    // The subject-group search is people-heavy, so it only serves articles that
    // name no garment — apparel has already had its catalogue searches above.
    if (!subjects.length) {
      for (const q of generalQueries) {
        const photos = await pexelsSearch(q);
        if (photos.length) {
          const pickUrl = pickPexelsUrl(photos, hash, groups, avoid, apparel, subjects);
          if (pickUrl) return pickUrl;
        }
      }
    }
  }

  // 2) Unsplash — backup pool of real photos, same relevance rules as Pexels.
  //    The narrow product phrase is asked first, then the broader subject phrase,
  //    because a crowded site has usually exhausted the narrow one.
  const primary = productSearches[0];
  const strictWords = primary?.strictWords || [];
  const pool: UnsplashPhoto[] = [];
  if (primary?.query) pool.push(...await unsplashSearch(primary.query));
  for (const q of generalQueries) {
    if (q === primary?.query) continue;
    pool.push(...await unsplashSearch(q));
  }

  const altOk = (r: UnsplashPhoto, words: string[], allowWorn: boolean) => {
    const alt = `${r.alt_description || ''} ${r.description || ''}`;
    if (isUnsuitableAlt(alt, apparel, allowWorn) || isOffTopicAlt(alt, subjects, allowWorn)) return false;
    if (!apparel) return true;
    // The photo has to name a garment the article is about. Unsplash alt text is
    // machine-written and happily calls a door curtain "a pair of pants hanging on
    // a wall", so the first tier wants a catalogue cue, the attribute-qualified
    // search has to show the attribute, and only a second tier accepts the garment
    // being worn.
    if (!allowWorn && !STRONG_PRODUCT_ALT_RE.test(alt)) return false;
    if (words.length && !words.some((w) => new RegExp(`\\b${escapeRe(w.toLowerCase())}\\b`, 'i').test(alt))) return false;
    return subjects.length
      ? subjects.some((s) => matchesAny(alt, s.synonyms))
      : matchesAny(alt, GENERIC_GARMENT.synonyms);
  };

  let results = pool.filter((r) => altOk(r, strictWords, false));
  if (!results.length) {
    // Outfit photography is plentiful, so the worn tier is worth a further page
    // of each search.
    const wide = [...pool];
    if (primary?.query) wide.push(...await unsplashSearch(primary.query, 30, 2));
    for (const q of generalQueries) {
      if (q === primary?.query) continue;
      wide.push(...await unsplashSearch(q, 30, 2));
    }
    results = wide.filter((r) => altOk(r, strictWords, true));
  }

  // Same rotation + no-repeat rule as Pexels, so sibling articles never share a
  // photo.
  for (let i = 0; i < results.length; i++) {
    const url = results[(hash + i) % results.length].urls?.regular;
    if (url && !avoid.has(imageKey(url))) return url;
  }

  // Nothing relevant found. Returning no image is deliberate.
  return '';
}

// Loopback check for images this app serves itself, so the verification never
// depends on public DNS / hairpin NAT.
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

// Downscale stock URLs before sending them to the vision model — the library
// renditions are 1-3 MB and overflow free vision token limits.
function visionSizedUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.host === 'images.pexels.com') {
      u.search = 'auto=compress&cs=tinysrgb&w=600';
      return u.href;
    }
    if (u.host === 'images.unsplash.com') {
      u.searchParams.set('w', '600');
      u.searchParams.set('q', '60');
      return u.href;
    }
  } catch {
    // Not a stock-library URL — send it as is.
  }
  return url;
}

async function imageAsDataUrl(url: string, timeoutMs: number): Promise<string | null> {
  try {
    const res = await fetch(visionSizedUrl(url), { signal: AbortSignal.timeout(timeoutMs) });
    const type = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (!res.ok || !type.startsWith('image/')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 4_000 || buf.byteLength > 4_000_000) return null;
    return `data:${type};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

// Picture-editor check: ask the vision model whether a candidate photo really
// illustrates this article. Returns null when no vision backend answers, so a
// photo is never withheld just because the checker is unavailable.
async function photoMatchesArticle(url: string, topic: string, context?: string, imageQuery?: string): Promise<boolean | null> {
  const dataUrl = await imageAsDataUrl(url, 30_000);
  if (!dataUrl) return null;
  // Apparel posts now follow the article's own photo brief too (a person
  // wearing the garment in a real setting), so the editor checks the photo
  // against that scene and the garment instead of a stock catalogue look.
  const apparel = APPAREL_RE.test(`${topic} ${context || ''}`);
  const subjects = apparel ? detectGarmentSubjects(topic, context) : [];
  let brief: string;
  if (imageQuery) {
    brief = `Editor's photo brief: ${imageQuery}`;
  } else if (apparel && subjects.length) {
    brief = `Expected photo: a real photograph showing ${subjects[0].noun} in the context the article describes.`;
  } else {
    brief = '';
  }
  const apparelRule = imageQuery
    ? 'The photo must show what this specific article is about — the garment (worn by a person or clearly displayed) in the scene the brief describes. Reject a generic flat lay or folded stack that ignores the brief, a different garment, stray accessories (shoes, bags, jewelry), a visible brand label, logo or watermark, a measuring tape or body-part close-up, laundry, blurry frames or an unrelated scene.'
    : 'The photo must DIRECTLY show the garment the article is about. Reject it if it shows a different garment, stray accessories (shoes, bags, jewelry), a visible brand label, logo or watermark, a measuring tape or body-part close-up, laundry, blurry frames or an unrelated scene.';
  const instruction = [
    'You are the picture editor of a business blog. Decide whether the attached stock photo is the right featured image for this article.',
    `Article title: ${topic}`,
    context ? `Article context: ${context.slice(0, 400)}` : '',
    brief,
    apparel
      ? apparelRule
      : 'The photo must DIRECTLY show what the article is about — the same product, task, place or activity a reader expects. Reject it if it shows a different subject, a generic mood shot, a visible brand name, logo or watermark, screens full of unreadable text, blurry frames, or unrelated street or night snapshots.',
    'Reply with JSON only: {"relevant": true} or {"relevant": false, "reason": "short reason"}',
  ].filter(Boolean).join('\n');
  try {
    const answer = await analyzeMedia(dataUrl, instruction);
    if (!answer) return null;
    const verdict = /"relevant"\s*:\s*(true|false)/i.exec(answer);
    if (verdict) return verdict[1].toLowerCase() === 'true';
    if (/\b(not relevant|irrelevant|unrelated)\b/i.test(answer)) return false;
    if (/\brelevant\b/i.test(answer)) return true;
    return null;
  } catch {
    return null;
  }
}

// Verify the image before publishing so a dead hotlink never ships. Each
// candidate must both load and pass the picture-editor check; a rejected photo
// is excluded and the next-best pick gets its turn. An article is never held up
// over its picture: if no provider serves a matching photo, the post publishes
// without one.
export async function getVerifiedBlogImage(topic: string, context?: string, avoidUrls: string[] = [], content?: string, options?: BlogImageOptions): Promise<string> {
  const tried = new Set(avoidUrls);
  // The article's photo brief runs first. If its candidate pool cannot produce a
  // photo that passes the picture-editor check, fall back to the title-derived
  // search instead of publishing the card with no image at all.
  const passes: Array<BlogImageOptions | undefined> = options?.imageQuery ? [options, undefined] : [options];
  for (const pass of passes) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const url = await getBlogImage(topic, context, [...tried], content, pass);
      if (!url) break;
      if (!(await imageLoads(url, 60_000))) {
        tried.add(url);
        continue;
      }
      const relevant = await photoMatchesArticle(url, topic, context, pass?.imageQuery);
      if (relevant !== false) return url;
      tried.add(url);
    }
  }
  return '';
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
