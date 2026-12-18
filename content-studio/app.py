"""AINOS Content Studio - self-hosted captions, blogs and cover images.

Runs as a loopback side service next to the Next.js app (like gst-scraper and
template-extractor), on port 5005 by default.

  POST /api/v1/captions   -> social captions for the selected platforms
  POST /api/v1/blog       -> complete markdown article JSON
  GET  /api/v1/image      -> generated editorial cover PNG
  GET  /api/v1/health     -> liveness + whether a local LLM is configured

Zero paid APIs. Text is written by a local open-source model when
CONTENT_STUDIO_LLM_URL is configured and reachable, otherwise by the
built-in editorial composer. Images are always drawn locally with Pillow.
"""

import hmac
import os
import re
import time

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    pass

from flask import Flask, Response, jsonify, request

import captions as caption_writer
import composer as blog_writer
import imagegen
import llm

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024

# Shared secret checked on every request when set. The Next.js app sends it as
# X-Studio-Token; the service also listens on loopback only, so this stays an
# internal side service with no browser/CORS access and no public port.
AUTH_TOKEN = (os.environ.get("CONTENT_STUDIO_TOKEN") or "").strip()


def _provided_token() -> str:
    header = (request.headers.get("X-Studio-Token") or "").strip()
    if header:
        return header
    auth = (request.headers.get("Authorization") or "").strip()
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return ""


@app.before_request
def _require_token():
    if not AUTH_TOKEN:
        return None
    provided = _provided_token()
    if not provided or not hmac.compare_digest(provided, AUTH_TOKEN):
        return jsonify({"error": "Unauthorized"}), 401
    return None


@app.after_request
def _security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if not (response.mimetype or "").startswith("image/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.errorhandler(413)
def _payload_too_large(_err):
    return jsonify({"error": "Request body too large"}), 413

TONE_WORDS = {
    "engaging": "engaging and lively",
    "professional": "professional and clear",
    "casual": "casual and friendly",
    "bold": "bold and direct",
    "educational": "educational and clear",
    "inspirational": "inspiring and encouraging",
}


def _clip(value, limit: int, default: str = "") -> str:
    text = str(value or "").strip()
    if not text:
        return default
    return text[:limit]


def _log(message: str) -> None:
    print(f"[content-studio] {message}", flush=True)


@app.route("/api/v1/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "service": "content-studio",
        "mode": "local-llm" if llm.is_configured() else "offline-composer",
        "llm_configured": llm.is_configured(),
        "llm_model": llm.model_name() if llm.is_configured() else None,
    })


# ─── Captions ───────────────────────────────────────────────────────────────

CAPTION_PLATFORM_SPECS = {
    "instagram": "Instagram: up to 2,200 chars. Emojis, line breaks, strong first-line hook, 5-10 hashtags, clear CTA.",
    "tiktok": "TikTok: max 300 chars. Punchy and short, 3-5 hashtags, hook in the first words.",
    "youtube": "YouTube Shorts: max 5,000 chars. SEO title-like hook plus description, 3-5 hashtags.",
    "linkedin": "LinkedIn: max 3,000 chars. Professional thought-leadership, one clear insight, 3-5 hashtags, strong opening line.",
    "twitter": "X (Twitter): max 280 chars. Ultra concise, 1-2 hashtags, a question or sharp take.",
    "facebook": "Facebook: conversational and community-focused, include a question, 2-3 hashtags.",
}


def _llm_captions(payload: dict, platforms: list[str], subject: str) -> dict | None:
    if not llm.is_configured():
        return None
    tone = str(payload.get("tone") or "engaging").lower()
    language = str(payload.get("language") or "english").lower()
    lang_label = {"hinglish": "Hinglish (Roman-script Hindi + English)", "hindi": "Hindi (Devanagari script)"}.get(language, "English")
    system_prompt = (
        "You are an expert social media caption writer. Return ONLY valid JSON, no markdown, no commentary. "
        'Schema: {"platforms":[{"platform":"instagram","caption":"text","hooks":["h1","h2","h3"],"hashtags":["#tag1","#tag2"]}],'
        '"generalTips":["tip 1","tip 2"]}. Include exactly one object for every requested platform, in the same order.'
    )
    specs = "\n".join(CAPTION_PLATFORM_SPECS[p] for p in platforms if p in CAPTION_PLATFORM_SPECS)
    user_prompt = (
        f"Write social media captions about: {subject}\n"
        f"Tone: {TONE_WORDS.get(tone, tone)}\nLanguage: {lang_label}\n"
        f"Platforms (return all {len(platforms)}): {', '.join(platforms)}\n\n{specs}\n\n"
        "Rules: every caption must be about the given subject, practical and specific; "
        "never invent statistics, prices, awards or customer claims; make each platform's caption feel native to that platform. "
        "Output JSON only."
    )
    raw = llm.chat(system_prompt, user_prompt, json_mode=True, timeout=60)
    parsed = llm.parse_json_object(raw)
    if not parsed or not isinstance(parsed.get("platforms"), list) or not parsed["platforms"]:
        return None
    result_platforms = []
    seen = set()
    for item in parsed["platforms"]:
        if not isinstance(item, dict):
            continue
        platform = caption_writer.normalize_platform(item.get("platform"))
        if not platform or platform in seen:
            continue
        seen.add(platform)
        caption = _clip(item.get("caption"), 6000)
        if not caption:
            continue
        hooks = [str(h).strip() for h in (item.get("hooks") or []) if str(h).strip()][:3]
        hashtags = []
        for tag in (item.get("hashtags") or []):
            cleaned = re.sub(r"\s+", "", str(tag or "").strip())
            if not cleaned:
                continue
            if not cleaned.startswith("#"):
                cleaned = "#" + cleaned
            if 2 <= len(cleaned) <= 50 and cleaned.lower() not in {t.lower() for t in hashtags}:
                hashtags.append(cleaned)
        result_platforms.append({
            "platform": platform,
            "caption": caption,
            "hooks": hooks,
            "hashtags": hashtags[:30 if platform == "instagram" else 10],
        })
    if not result_platforms:
        return None
    general = [str(t).strip() for t in (parsed.get("generalTips") or []) if str(t).strip()][:6]
    return {"platforms": result_platforms, "generalTips": general, "source": "local-llm"}


@app.route("/api/v1/captions", methods=["POST"])
@app.route("/api/v1/caption", methods=["POST"])
def captions_endpoint():
    payload = request.get_json(silent=True) or {}
    topic = _clip(payload.get("topic"), 500)
    description = _clip(payload.get("videoDescription") or payload.get("description"), 1500)
    if not topic and not description:
        return jsonify({"error": "topic or videoDescription is required"}), 400

    requested = payload.get("platforms")
    platforms = []
    if isinstance(requested, list):
        for raw in requested:
            key = caption_writer.normalize_platform(raw)
            if key and key not in platforms:
                platforms.append(key)
    if not platforms:
        platforms = list(caption_writer.ALL_PLATFORMS)

    subject = (topic or description)[:70]
    offline = caption_writer.generate_captions({
        "topic": topic or description,
        "videoDescription": description,
        "tone": payload.get("tone") or "engaging",
        "language": payload.get("language") or "english",
        "platforms": platforms,
    })

    # If a local LLM is configured, try it first and fill any missing platforms
    # from the offline writer so the response is always complete.
    llm_result = None
    try:
        llm_result = _llm_captions(payload, platforms, subject)
    except Exception as exc:  # pragma: no cover - defensive
        _log(f"LLM caption path failed: {exc}")
    if llm_result:
        got = {p["platform"] for p in llm_result["platforms"]}
        for fallback in offline["platforms"]:
            if fallback["platform"] not in got:
                llm_result["platforms"].append(fallback)
        if not llm_result.get("generalTips"):
            llm_result["generalTips"] = offline["generalTips"]
        return jsonify(llm_result)

    return jsonify(offline)


# ─── Blog article ───────────────────────────────────────────────────────────

LENGTH_WORDS = {
    "short": "450-550",
    "medium": "900-1200",
    "long": "1500-1800",
    "extra-long": "1800-2200",
}

# Minimum words / H2 sections per length, mirrored by the TypeScript gates in
# src/lib/blog-generate-job.ts and src/lib/schedule-generator.ts.
LENGTH_LIMITS = {
    "short": (400, 3),
    "medium": (800, 5),
    "long": (1300, 7),
    "extra-long": (1500, 8),
}


def _tidy_markdown(value: str) -> str:
    text = str(value or "")
    text = re.sub(r"^\s*```(?:markdown|md)?\s*\n", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\n```\s*$", "", text)
    text = re.sub(r"!\[[^\]]*\]\([^)]+\)\n?", "", text)
    text = re.sub(r"<img[^>]*>\n?", "", text, flags=re.IGNORECASE)
    text = re.sub(r"^\s*#\s+[^\n]+\n+", "", text)
    text = re.sub(r"[ \t]*\{#[^}\n]*\}", "", text)
    text = re.sub(r"^##\s+Table of Contents\b[^\n]*\n[\s\S]*?(?=^##\s)", "", text, flags=re.IGNORECASE | re.MULTILINE)
    text = re.sub(r"\[([^\]]+)\]\(#[^)]*\)", r"\1", text)
    return text.strip()


def _llm_blog(payload: dict) -> dict | None:
    if not llm.is_configured():
        return None
    topic = _clip(payload.get("topic"), 300)
    keywords = _clip(payload.get("keywords"), 300)
    industry = _clip(payload.get("industry"), 120)
    tone = str(payload.get("tone") or "professional").strip()
    length = str(payload.get("length") or "medium").strip().lower()
    if length not in LENGTH_WORDS:
        length = "medium"
    language = str(payload.get("language") or "english").strip().lower()
    lang_name = {"hi": "Hindi", "mr": "Marathi", "english": "English"}.get(language, "English")

    min_words, min_sections = LENGTH_LIMITS.get(length, (800, 5))
    faq_count = 3 if length == "short" else 5
    year = time.gmtime().tm_year
    system_prompt = (
        "You are an expert SEO and AEO content writer. Write a genuinely useful, publication-ready blog article. "
        "Never invent statistics, citations, awards, prices, company claims or testimonials. Label hypothetical scenarios clearly. "
        "No image URLs or markdown images, no HTML, no code fences, no {#anchor} syntax, and no Table of Contents section "
        "(the site renders its own TOC). Never repeat generic headings like 'Practical Scenario 1/2/3', 'Pro Tip' or 'Industry Insight'. "
        "Use clean markdown with ## for H2 and ### for H3; do not include an H1. "
        f"Write {LENGTH_WORDS[length]} words with at least {min_sections} H2 sections of 180-280 words each "
        f"(including Introduction, body sections, Frequently Asked Questions with {faq_count} questions, and Conclusion with a CTA). "
        f"Use {year} for any present-day or trend reference. Start with a 40-60 word direct answer paragraph. "
        'Respond with ONLY valid JSON: {"title":"50-60 char title","slug":"url-friendly-slug","excerpt":"140-155 char meta description",'
        '"content":"full markdown article","tags":["tag1","tag2","tag3","tag4","tag5"],"category":"category"}.'
    )
    user_prompt = (
        f"Topic: {topic}\nKeywords: {keywords or 'derive from the topic'}\n"
        f"Industry: {industry or 'general business'}\nTone: {tone}\nLanguage: {lang_name}\n"
        "Return JSON only."
    )
    raw = llm.chat(system_prompt, user_prompt, json_mode=True, timeout=180)
    parsed = llm.parse_json_object(raw)
    if not parsed:
        return None
    content = _tidy_markdown(parsed.get("content") or "")
    issue = blog_writer.quality_issue(content, min_words=min_words, min_sections=min_sections)
    if issue:
        _log(f"Local LLM draft rejected ({issue}) - using offline composer")
        return None
    title = _clip(parsed.get("title"), 120) or topic
    slug = re.sub(r"[^a-z0-9]+", "-", (_clip(parsed.get("slug"), 120) or title).lower()).strip("-")[:90]
    excerpt = _clip(parsed.get("excerpt"), 200)
    if len(excerpt) < 40:
        excerpt = composer_excerpt(content)
    tags_raw = parsed.get("tags")
    tags = []
    if isinstance(tags_raw, list):
        for tag in tags_raw:
            cleaned = re.sub(r"^#", "", str(tag or "").strip())[:40]
            if cleaned and cleaned.lower() not in {t.lower() for t in tags}:
                tags.append(cleaned)
    if len(tags) < 5:
        fallback = blog_writer.compose_blog(topic, keywords, tone, length, industry, language)
        for tag in fallback["tags"]:
            if tag.lower() not in {t.lower() for t in tags}:
                tags.append(tag)
    return {
        "title": title,
        "slug": slug or "blog-post",
        "excerpt": excerpt,
        "content": content,
        "tags": tags[:7],
        "category": _clip(parsed.get("category"), 60) or _clip(industry, 60) or "General Business",
        "source": "local-llm",
    }


def composer_excerpt(content: str) -> str:
    for para in re.split(r"\n{2,}", content or ""):
        p = para.strip()
        if p and not re.match(r"^(#|-|\*|\d+\.|>|\|)", p):
            plain = re.sub(r"[#*_`>\[\]]", "", p)
            plain = re.sub(r"\s+", " ", plain).strip()
            if len(plain) > 158:
                plain = plain[:155].rsplit(" ", 1)[0] + "..."
            return plain
    return (content or "")[:160]


@app.route("/api/v1/blog", methods=["POST"])
@app.route("/api/v1/article", methods=["POST"])
def blog_endpoint():
    payload = request.get_json(silent=True) or {}
    topic = _clip(payload.get("topic"), 300)
    if not topic:
        return jsonify({"error": "topic is required"}), 400
    started = time.time()

    llm_result = None
    try:
        llm_result = _llm_blog(payload)
    except Exception as exc:  # pragma: no cover - defensive
        _log(f"LLM blog path failed: {exc}")
    if llm_result:
        _log(f"blog via local LLM in {time.time() - started:.1f}s")
        return jsonify(llm_result)

    length = _clip(payload.get("length"), 30, "medium").lower()
    result = blog_writer.compose_blog(
        topic=topic,
        keywords=_clip(payload.get("keywords"), 300),
        tone=_clip(payload.get("tone"), 40, "professional"),
        length=length,
        industry=_clip(payload.get("industry"), 120),
        language=_clip(payload.get("language"), 20, "english"),
    )
    # Never return an article that fails AINOS's own quality gate.
    min_words, min_sections = LENGTH_LIMITS.get(length, (800, 5))
    issue = blog_writer.quality_issue(result["content"], min_words=min_words, min_sections=min_sections)
    if issue:
        _log(f"offline blog failed quality check: {issue}")
        return jsonify({"error": f"Could not produce a complete article: {issue}"}), 500
    _log(f"blog via offline composer in {time.time() - started:.2f}s ({blog_writer.count_words(result['content'])} words)")
    return jsonify(result)


# ─── Cover image ────────────────────────────────────────────────────────────

@app.route("/api/v1/image", methods=["GET"])
def image_endpoint():
    prompt = _clip(request.args.get("prompt") or request.args.get("topic"), 240, "Practical business insights")
    try:
        seed = int(request.args.get("seed") or 0)
    except (TypeError, ValueError):
        seed = 0
    seed = max(-1_000_000_000, min(1_000_000_000, seed))
    try:
        width = int(request.args.get("w") or request.args.get("width") or 1200)
        height = int(request.args.get("h") or request.args.get("height") or 630)
    except (TypeError, ValueError):
        width, height = 1200, 630
    width = max(600, min(1920, width))
    height = max(320, min(1080, height))
    try:
        png = imagegen.render_cover(prompt, seed=seed, width=width, height=height)
        return Response(png, mimetype="image/png", headers={
            "Cache-Control": "public, max-age=31536000, immutable",
        })
    except Exception as exc:
        _log(f"image generation failed: {exc}")
        return jsonify({"error": "Image generation failed"}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5005"))
    host = (os.environ.get("CONTENT_STUDIO_HOST") or "127.0.0.1").strip()
    if host not in ("127.0.0.1", "localhost", "::1") and not AUTH_TOKEN:
        _log("WARNING: non-loopback host without CONTENT_STUDIO_TOKEN - set a token before exposing")
    auth_mode = "token" if AUTH_TOKEN else "loopback-only"
    try:
        from waitress import serve
        _log(f"listening on {host}:{port} (mode={'local-llm' if llm.is_configured() else 'offline-composer'}, auth={auth_mode})")
        serve(app, host=host, port=port, threads=4)
    except ImportError:
        app.run(host=host, port=port, threaded=True)
