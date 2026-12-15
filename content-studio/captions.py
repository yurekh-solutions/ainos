"""Offline social-caption writer for the AINOS Content Studio.

Produces the same JSON shape the /api/social-caption route already expects:
platforms -> [{platform, caption, hooks, hashtags}] plus generalTips.
No API key, no network and no rate limit.
"""

import hashlib
import random
import re

ALL_PLATFORMS = ["instagram", "tiktok", "youtube", "linkedin", "twitter", "facebook"]

PLATFORM_ALIASES = {
    "instagram": "instagram",
    "ig": "instagram",
    "tiktok": "tiktok",
    "youtube": "youtube",
    "youtubeshorts": "youtube",
    "shorts": "youtube",
    "linkedin": "linkedin",
    "twitter": "twitter",
    "x": "twitter",
    "facebook": "facebook",
    "fb": "facebook",
}

STOPWORDS = {
    "the", "and", "for", "with", "from", "that", "this", "your", "you", "are",
    "was", "were", "will", "have", "has", "had", "how", "what", "when", "where",
    "why", "which", "who", "into", "over", "after", "before", "about", "more",
    "most", "best", "top", "guide", "tips", "ways", "ideas", "business", "brand",
    "company", "new", "today", "simple", "easy", "practical", "complete",
}

TONES = {"engaging", "professional", "casual", "bold", "educational", "inspirational"}

LANGUAGE_COPY = {
    "english": {
        "hooks": {
            "engaging": [
                "Stop scrolling - this is for anyone working on {subject}.",
                "Here is a fresh way to think about {subject}.",
                "You will want to save this idea about {subject}.",
            ],
            "professional": [
                "A clear, practical view of {subject}.",
                "What well-run teams get right about {subject}.",
                "Three things to know before your next step with {subject}.",
            ],
            "casual": [
                "Let's talk about {subject} - the simple way.",
                "No jargon today, just a useful take on {subject}.",
                "Here is a relaxed, practical take on {subject}.",
            ],
            "bold": [
                "Most teams overcomplicate {subject}. Stop.",
                "Your {subject} plan is missing one boring step.",
                "Forget the hype: {subject} is built on three basics.",
            ],
            "educational": [
                "{subject}, explained without the clutter.",
                "A quick lesson on making {subject} work in real life.",
                "The simple framework behind good {subject}.",
            ],
            "inspirational": [
                "Small, steady steps turn {subject} into real momentum.",
                "You do not need a giant leap - just a clearer plan for {subject}.",
                "Progress with {subject} starts with one honest review.",
            ],
        },
        "subject_hooks": [
            "{subject} is a process, not a lucky break.",
            "Good {subject} comes from a few simple habits.",
            "Make {subject} easier for your whole team to follow.",
        ],
        "openers": [
            "Here is how to keep {subject} clear and practical:",
            "{subject} gets easier when you focus on the basics:",
            "A simple way to approach {subject}:",
        ],
        "bullets": [
            "Start with one clear outcome instead of changing everything at once.",
            "Write down the steps your team already follows so the gaps become obvious.",
            "Track progress with one simple measure that everyone understands.",
            "Automate repeatable handoffs and keep human judgement where it matters.",
            "Review results monthly and improve one step at a time.",
        ],
        "ctas": [
            "Which tip are you trying first? Tell us in the comments.",
            "Save this post for your next planning session.",
            "Send this to someone working on {subject} right now.",
            "Follow for more practical ideas on {subject}.",
            "What is your biggest question about {subject}? Ask below.",
        ],
        "questions": [
            "What is the one step you can improve this week?",
            "Which of these points matters most for your team?",
            "Have you tried this approach before?",
        ],
        "tips": [
            "Post when your audience is most active and reply to early comments.",
            "Use the first line as the hook and keep the value short and specific.",
            "Pair each post with one clear call to action.",
            "Reuse your best-performing hook as the opening line for a short video.",
            "Keep hashtags relevant to the topic instead of unrelated trending tags.",
        ],
        "bullet_prefix": "•",
    },
    "hinglish": {
        "hooks": {
            "engaging": [
                "Ruko - {subject} ke liye yeh simple idea dekho.",
                "Aaj baat karte hain {subject} ki, bilkul easy style mein.",
                "Yeh post save kar lo agar {subject} par kaam kar rahe ho.",
            ],
            "professional": [
                "{subject} par ek clear aur practical perspective.",
                "Smart teams {subject} ko leke kya sahi karti hain.",
                "{subject} par next step lene se pehle yeh 3 baatein.",
            ],
            "casual": [
                "Chalo {subject} ko simple tarike se samjhte hain.",
                "Bina heavy words ke, {subject} ka ek useful take.",
                "{subject} ke liye ek easy going plan.",
            ],
            "bold": [
                "Most log {subject} ko unnecessarily complicated bana dete hain.",
                "Aapke {subject} plan mein ek boring step missing hai.",
                "Hype chhodo - {subject} teen basics par chalta hai.",
            ],
            "educational": [
                "{subject} ka simple explanation, bina confusion ke.",
                "Real life mein {subject} kaise kaam karta hai - quick lesson.",
                "Good {subject} ke peeche ka simple framework.",
            ],
            "inspirational": [
                "Chhote consistent steps {subject} ko real momentum dete hain.",
                "Bada jump nahi chahiye - bas {subject} ka ek clear plan chahiye.",
                "{subject} mein progress ek honest review se shuru hoti hai.",
            ],
        },
        "subject_hooks": [
            "{subject} ek process hai, koi lucky break nahi.",
            "Achha {subject} kuch simple habits se aata hai.",
            "{subject} ko poori team ke liye easy banao.",
        ],
        "openers": [
            "{subject} ko clear aur practical rakhne ka tarika:",
            "{subject} tab easy hota hai jab basics par focus karo:",
            "{subject} ko approach karne ka simple tarika:",
        ],
        "bullets": [
            "Pehle ek clear outcome decide karo, sab kuch ek saath change mat karo.",
            "Jo steps team already follow karti hai unhe likho, gaps khud dikh jayenge.",
            "Ek simple measure se progress track karo jo sabko samajh aaye.",
            "Repeat hone wale kaam automate karo, judgement insaan ke paas rakho.",
            "Monthly results review karo aur ek step at a time improve karo.",
        ],
        "ctas": [
            "Aap kaunsi tip pehle try karoge? Comment karo.",
            "Yeh post next planning session ke liye save kar lo.",
            "Yeh {subject} par kaam karne wale kisi dost ko bhejo.",
            "{subject} par aur practical ideas ke liye follow karo.",
            "{subject} ke baare mein aapka sabse bada sawal kya hai?",
        ],
        "questions": [
            "Is week aap kaunsa ek step improve kar sakte ho?",
            "Aapki team ke liye inmein se kaunsa point sabse zaroori hai?",
            "Kya aapne yeh approach pehle try kiya hai?",
        ],
        "tips": [
            "Jab audience most active ho tab post karo aur early comments ka reply do.",
            "Pehli line ko hook banao aur value short aur specific rakho.",
            "Har post mein ek clear call to action rakho.",
            "Best hook ko short video ki opening line ke roop mein reuse karo.",
            "Hashtags topic se related rakho, random trending tags mat lagao.",
        ],
        "bullet_prefix": "•",
    },
    "hindi": {
        "hooks": {
            "engaging": [
                "रुकिए - {subject} के लिए यह आसान विचार देखिए।",
                "आज बात करते हैं {subject} की, बिल्कुल सरल तरीके से।",
                "अगर {subject} पर काम कर रहे हैं तो यह पोस्ट सेव कर लीजिए।",
            ],
            "professional": [
                "{subject} पर एक साफ और व्यावहारिक नजरिया।",
                "अच्छी टीमें {subject} को लेकर क्या सही करती हैं।",
                "{subject} में अगला कदम उठाने से पहले यह तीन बातें।",
            ],
            "casual": [
                "चलिए {subject} को आसान भाषा में समझते हैं।",
                "बिना भारी शब्दों के, {subject} पर एक काम की बात।",
                "{subject} के लिए एक सरल योजना।",
            ],
            "bold": [
                "ज्यादातर लोग {subject} को बेवजह मुश्किल बना देते हैं।",
                "आपकी {subject} योजना में एक जरूरी कदम छूट रहा है।",
                "शोर छोड़िए - {subject} तीन बुनियादी बातों पर चलता है।",
            ],
            "educational": [
                "{subject} की आसान व्याख्या, बिना उलझन के।",
                "असल जिंदगी में {subject} कैसे काम करता है - छोटा पाठ।",
                "अच्छे {subject} के पीछे का सरल ढांचा।",
            ],
            "inspirational": [
                "छोटे लगातार कदम {subject} को असली रफ्तार देते हैं।",
                "बड़ी छलांग नहीं चाहिए - बस {subject} की साफ योजना चाहिए।",
                "{subject} में प्रगति एक ईमानदार समीक्षा से शुरू होती है।",
            ],
        },
        "subject_hooks": [
            "{subject} एक प्रक्रिया है, कोई किस्मत का खेल नहीं।",
            "अच्छा {subject} कुछ आसान आदतों से आता है।",
            "{subject} को पूरी टीम के लिए आसान बनाइए।",
        ],
        "openers": [
            "{subject} को साफ और व्यावहारिक रखने का तरीका:",
            "{subject} तब आसान होता है जब बुनियादी बातों पर ध्यान दें:",
            "{subject} को शुरू करने का सरल तरीका:",
        ],
        "bullets": [
            "पहले एक साफ लक्ष्य तय करें, सब कुछ एक साथ बदलने की जरूरत नहीं।",
            "टीम जो कदम पहले से उठाती है उन्हें लिखें, कमियां खुद दिखेंगी।",
            "एक आसान पैमाने से प्रगति ट्रैक करें जो सबको समझ आए।",
            "बार-बार होने वाले काम ऑटोमेट करें, फैसला इंसान के पास रखें।",
            "हर महीने नतीजे देखें और एक-एक कदम सुधार करें।",
        ],
        "ctas": [
            "आप कौन सी बात पहले आजमाएंगे? नीचे कमेंट करें।",
            "यह पोस्ट अगली योजना के लिए सेव कर लीजिए।",
            "{subject} पर काम करने वाले किसी साथी को यह भेजिए।",
            "{subject} पर और व्यावहारिक विचारों के लिए फॉलो करें।",
            "{subject} के बारे में आपका सबसे बड़ा सवाल क्या है?",
        ],
        "questions": [
            "इस हफ्ते आप कौन सा एक कदम सुधार सकते हैं?",
            "आपकी टीम के लिए इनमें से कौन सी बात सबसे जरूरी है?",
            "क्या आपने यह तरीका पहले आजमाया है?",
        ],
        "tips": [
            "जब दर्शक सबसे ज्यादा सक्रिय हों तब पोस्ट करें और शुरुआती कमेंट का जवाब दें।",
            "पहली पंक्ति को हुक बनाइए और बात छोटी व साफ रखिए।",
            "हर पोस्ट में एक स्पष्ट कॉल टू एक्शन रखिए।",
            "सबसे अच्छे हुक को शॉर्ट वीडियो की शुरुआती लाइन में दोहराइए।",
            "हैशटैग विषय से जुड़े रखिए, बिना मतलब के ट्रेंडिंग टैग न जोड़िए।",
        ],
        "bullet_prefix": "•",
    },
}

GENERIC_HASHTAGS = [
    "BusinessGrowth", "SmallBusiness", "BusinessTips", "GrowthStrategy",
    "Productivity", "Leadership", "MarketingTips", "BusinessStrategy",
    "WorkSmarter", "EntrepreneurLife", "TeamWork", "DigitalBusiness",
]

PLATFORM_LIMITS = {
    "instagram": 2200,
    "tiktok": 300,
    "youtube": 5000,
    "linkedin": 3000,
    "twitter": 280,
    "facebook": 63206,
}

PLATFORM_HASHTAG_COUNT = {
    "instagram": 9,
    "tiktok": 4,
    "youtube": 4,
    "linkedin": 4,
    "twitter": 2,
    "facebook": 3,
}


def normalize_platform(raw) -> str | None:
    key = re.sub(r"[^a-z]", "", str(raw or "").lower())
    if not key:
        return None
    if key in PLATFORM_ALIASES:
        return PLATFORM_ALIASES[key]
    for needle, canonical in (
        ("instagram", "instagram"), ("tiktok", "tiktok"), ("youtube", "youtube"),
        ("linkedin", "linkedin"), ("twitter", "twitter"), ("facebook", "facebook"),
    ):
        if needle in key:
            return canonical
    return None


def _clean_subject(topic: str, description: str) -> str:
    raw = (topic or description or "").strip()
    raw = re.sub(r"\s+", " ", raw).strip(" \"'")
    if not raw:
        raw = "your business"
    if len(raw) > 70:
        raw = raw[:70].rsplit(" ", 1)[0].strip() or raw[:70]
    return raw


def _subject_words(subject: str) -> list[str]:
    words = []
    for w in re.findall(r"[A-Za-z0-9]+", subject):
        if len(w) > 3 and w.lower() not in STOPWORDS and w not in words:
            words.append(w)
    return words[:4]


def _hashtags(subject: str, count: int, rng: random.Random) -> list[str]:
    words = _subject_words(subject)
    tags: list[str] = []
    for w in words[:3]:
        tags.append("#" + w[:1].upper() + w[1:])
    pool = list(GENERIC_HASHTAGS)
    rng.shuffle(pool)
    for tag in pool:
        if len(tags) >= count:
            break
        if "#" + tag not in tags:
            tags.append("#" + tag)
    seen = set()
    out = []
    for tag in tags:
        clean = re.sub(r"[^#A-Za-z0-9_]", "", tag)
        if len(clean) > 1 and clean.lower() not in seen:
            seen.add(clean.lower())
            out.append(clean)
    return out[:count]


def _fit_total(caption: str, hook: str, hashtags: list[str], limit: int) -> str:
    """Trim caption text if hook + caption + hashtags would exceed platform limit."""
    tags = " ".join(hashtags)
    suffix = f"\n\n{tags}" if tags else ""
    prefix = f"{hook}\n\n" if hook else ""
    remaining = limit - len(prefix) - len(suffix)
    if remaining < 20:
        return caption[:max(remaining, 20)]
    if len(caption) <= remaining:
        return caption
    trimmed = caption[:remaining - 1].rstrip()
    # Prefer ending at a sentence/line boundary when one is close to the cut.
    for sep in ("\n", ". ", " "):
        idx = trimmed.rfind(sep)
        if idx > remaining * 0.6:
            return trimmed[:idx].rstrip() + ("..." if sep != "." else ".")
    return trimmed + "..."


def _build_caption(platform: str, hook: str, bullets: list[str], cta: str, opener: str,
                   subject: str, lang: dict, rng: random.Random) -> str:
    bp = lang["bullet_prefix"]
    if platform == "instagram":
        picked = bullets[:3]
        return f"{opener}\n\n" + "\n".join(f"{bp} {b}" for b in picked) + f"\n\n{cta}"

    if platform == "tiktok":
        return f"{opener} {bullets[0]} {cta}"

    if platform == "youtube":
        picked = bullets[:3]
        return (
            f"{opener}\n\n"
            + "\n".join(f"{bp} {b}" for b in picked)
            + f"\n\n{cta}"
        )

    if platform == "linkedin":
        picked = bullets[:3]
        return (
            f"{opener}\n\n"
            + "Here is what works in practice:\n"
            + "\n".join(f"{bp} {b}" for b in picked)
            + f"\n\n{cta}"
        )

    if platform == "twitter":
        return f"{opener} {bullets[0]} {cta}"

    if platform == "facebook":
        picked = bullets[:2]
        return (
            f"{opener}\n\n"
            + " ".join(f"{bp} {b}" for b in picked)
            + f"\n\n{cta}"
        )

    return f"{opener}\n\n" + "\n".join(f"{bp} {b}" for b in bullets[:3]) + f"\n\n{cta}"


def generate_captions(payload: dict) -> dict:
    topic = str(payload.get("topic") or "").strip()
    description = str(payload.get("videoDescription") or payload.get("description") or "").strip()
    subject = _clean_subject(topic or description, "")
    tone = str(payload.get("tone") or "engaging").strip().lower()
    if tone not in TONES:
        tone = "engaging"
    language = str(payload.get("language") or "english").strip().lower()
    if language not in LANGUAGE_COPY:
        language = "english"
    copy = LANGUAGE_COPY[language]

    requested = payload.get("platforms")
    platforms: list[str] = []
    if isinstance(requested, list):
        for raw in requested:
            key = normalize_platform(raw)
            if key and key not in platforms:
                platforms.append(key)
    if not platforms:
        platforms = ALL_PLATFORMS

    seed_src = f"{subject}|{tone}|{language}"
    seed = int(hashlib.sha256(seed_src.encode("utf-8")).hexdigest()[:8], 16)
    rng = random.Random(seed)

    def fmt(template: str) -> str:
        return template.format(subject=subject)

    hooks_pool = [fmt(h) for h in copy["hooks"][tone]]
    hooks_pool += [fmt(h) for h in copy["subject_hooks"]]
    hooks_pool = list(dict.fromkeys(hooks_pool))

    all_bullets = list(copy["bullets"])
    rng.shuffle(all_bullets)
    openers = [fmt(o) for o in copy["openers"]]
    ctas = [fmt(c) for c in copy["ctas"]]

    out_platforms = []
    for index, platform in enumerate(platforms):
        prng = random.Random(seed + index * 97)
        hooks = prng.sample(hooks_pool, k=min(3, len(hooks_pool)))
        hook = hooks[0] if platform in ("twitter", "tiktok") else hooks[0]
        # For very tight platforms, prefer compact hooks.
        if platform in ("twitter", "tiktok"):
            short_hooks = [h for h in hooks_pool if len(h) <= 52]
            if short_hooks:
                hooks = prng.sample(short_hooks, k=min(3, len(short_hooks)))
                hook = hooks[0]
        opener = openers[prng.randrange(len(openers))]
        cta = ctas[(index + prng.randrange(len(ctas))) % len(ctas)]
        bullets = list(all_bullets)
        prng.shuffle(bullets)
        hashtags = _hashtags(subject, PLATFORM_HASHTAG_COUNT[platform], prng)
        caption = _build_caption(platform, hook, bullets, cta, opener, subject, copy, prng)
        caption = _fit_total(caption, hook, hashtags, PLATFORM_LIMITS[platform])
        out_platforms.append({
            "platform": platform,
            "caption": caption,
            "hooks": hooks,
            "hashtags": hashtags,
        })

    return {
        "platforms": out_platforms,
        "generalTips": list(copy["tips"]),
        "source": "offline-composer",
    }
