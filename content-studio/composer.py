"""Offline blog composer for the AINOS Content Studio.

This is the zero-dependency backup writer: it turns a topic, keywords,
industry and tone into a complete, structured markdown article that passes
the same quality checks AINOS applies to cloud-written articles (word count,
H2 sections, FAQ, no placeholders, no invented statistics).

The wording is composed from editorial patterns, not a live language model.
When CONTENT_STUDIO_LLM_URL is configured the llm.py client writes the article
instead, and this composer only validates or backs it up.
"""

import hashlib
import random
import re

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "if", "for", "nor", "on", "in", "of",
    "to", "from", "by", "at", "with", "about", "into", "over", "after", "before",
    "between", "under", "during", "through", "how", "what", "when", "where",
    "why", "which", "who", "whom", "this", "that", "these", "those", "is", "are",
    "was", "were", "be", "been", "being", "do", "does", "did", "will", "would",
    "shall", "should", "may", "might", "must", "can", "could", "vs", "via",
    "your", "you", "their", "they", "our", "we", "my", "it", "its", "as", "per",
    "out", "up", "down", "off", "again", "more", "most", "best", "top", "guide",
    "checklist", "complete", "ultimate", "essential", "ways", "tips", "new",
    "using", "use", "with", "without", "for", "and",
}

SMALL_WORDS = {"a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "nor", "of", "on", "or", "per", "the", "to", "via", "vs", "with"}

INDUSTRY_MAP = {
    "gst": "Finance and Compliance", "invoice": "Finance and Compliance", "accounting": "Finance and Compliance",
    "tax": "Finance and Compliance", "payroll": "HR and Payroll", "hr": "HR and Payroll",
    "recruit": "HR and Payroll", "crm": "Sales and Customer Relations", "sales": "Sales and Customer Relations",
    "lead": "Sales and Customer Relations", "marketing": "Marketing", "seo": "Marketing",
    "social": "Marketing", "content": "Marketing", "blog": "Marketing", "brand": "Marketing",
    "ecommerce": "eCommerce and Retail", "e-commerce": "eCommerce and Retail", "retail": "eCommerce and Retail",
    "inventory": "Operations and Inventory", "manufacturing": "Operations and Inventory", "warehouse": "Operations and Inventory",
    "restaurant": "Hospitality", "coffee": "Hospitality", "hotel": "Hospitality", "travel": "Hospitality",
    "health": "Healthcare", "clinic": "Healthcare", "education": "Education", "school": "Education",
    "real estate": "Real Estate", "construction": "Construction", "logistics": "Logistics",
    "software": "Technology", "saas": "Technology", "ai": "Technology", "automation": "Technology",
    "startup": "Startups", "small business": "Small Business", "finance": "Finance and Compliance",
    "customer": "Customer Service", "support": "Customer Service", "project": "Project Delivery",
}

LENGTH_PROFILES = {
    "short": {"sections": 3, "faq": 3, "min_words": 400},
    "medium": {"sections": 6, "faq": 5, "min_words": 700},
    "long": {"sections": 8, "faq": 5, "min_words": 700},
    "extra-long": {"sections": 13, "faq": 5, "min_words": 1800},
}


def count_words(markdown: str) -> int:
    plain = re.sub(r"<[^>]*>", "", markdown or "")
    plain = re.sub(r"[#*_`]", "", plain)
    return len([w for w in re.split(r"\s+", plain) if w])


def quality_issue(content: str, min_words: int = 700, min_sections: int = 4) -> str | None:
    """Mirror src/lib/blog-quality.ts so the fallback passes the same gate."""
    if not content:
        return "Article is empty"
    if re.match(r"^\s*[\[{]", content):
        return "Article contains an unparsed response"
    words = count_words(content)
    sections = len(re.findall(r"^##\s+\S", content, flags=re.MULTILINE))
    if words < min_words:
        return f"Article needs at least {min_words} words (received {words})"
    if sections < min_sections:
        return f"Article needs at least {min_sections} substantive sections"
    if re.search(r"AI generation was temporarily unavailable|Add your conclusion here|\bPoint [123]\b", content, re.IGNORECASE):
        return "Article contains unfinished placeholder text"
    return None


def _smart_title(text: str) -> str:
    text = re.sub(r"\s+", " ", (text or "").strip(" \"'")).strip()
    if not text:
        return "Business Growth Guide"
    words = text.split(" ")
    if any(w.isupper() and len(w) > 1 for w in words) or any(c.isupper() for c in text[1:]):
        return text
    out = []
    for i, w in enumerate(words):
        if i > 0 and w.lower() in SMALL_WORDS:
            out.append(w.lower())
        else:
            out.append(w[:1].upper() + w[1:].lower() if w.isalpha() else w)
    return " ".join(out)


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return slug[:90] or "blog-post"


def _guess_industry(topic: str, provided: str) -> str:
    if provided and provided.strip():
        return provided.strip()
    lower = topic.lower()
    for needle, label in INDUSTRY_MAP.items():
        if re.search(rf"\b{re.escape(needle)}\b", lower):
            return label
    return "growing businesses"


def _category_for(industry: str, topic: str) -> str:
    lower = f"{industry} {topic}".lower()
    mapping = [
        ("marketing", "Marketing"), ("seo", "Marketing"), ("social", "Marketing"),
        ("finance", "Finance"), ("gst", "Finance"), ("tax", "Finance"), ("account", "Finance"),
        ("hr", "HR & Payroll"), ("payroll", "HR & Payroll"), ("recruit", "HR & Payroll"),
        ("sales", "Sales"), ("crm", "Sales"), ("ecommerce", "eCommerce"), ("retail", "eCommerce"),
        ("health", "Healthcare"), ("education", "Education"), ("technology", "Technology"),
        ("software", "Technology"), ("operations", "Operations"), ("inventory", "Operations"),
        ("manufactur", "Operations"), ("hospitality", "Hospitality"), ("restaurant", "Hospitality"),
        ("real estate", "Real Estate"), ("logistics", "Logistics"),
    ]
    for needle, label in mapping:
        if needle in lower:
            return label
    return industry[:40] if industry else "General Business"


def _build_title(topic: str, industry: str) -> str:
    base = _smart_title(topic)
    if 40 <= len(base) <= 60:
        return base
    candidates = []
    if len(base) < 40:
        candidates = [
            f"{base}: A Practical Guide",
            f"{base} for {industry}",
            f"{base}: Practical Steps",
            f"{base}: Key Steps and Tips",
        ]
    elif len(base) > 60:
        words = base.split()
        trimmed = ""
        for w in words:
            if len(trimmed) + len(w) + 1 > 58:
                break
            trimmed = f"{trimmed} {w}".strip()
        if len(trimmed) >= 30:
            candidates = [trimmed, base]
        else:
            candidates = [base]
    for c in candidates:
        if 35 <= len(c) <= 62:
            return c
    return base


def _build_excerpt(topic: str, industry: str) -> str:
    lower = topic.lower()
    options = [
        f"Learn how {lower} works for {industry}: a clear framework, a step-by-step rollout, common mistakes to avoid, and the metrics that prove progress.",
        f"A practical guide to {lower} for {industry}, covering the framework, rollout steps, mistakes to avoid, and the metrics worth tracking.",
        f"Understand {lower} in practice: how to plan it, roll it out step by step, avoid common mistakes, and measure real progress in {industry}.",
    ]
    for text in options:
        if 140 <= len(text) <= 160:
            return text
    text = options[0]
    if len(text) > 160:
        text = text[:157].rsplit(" ", 1)[0].rstrip(",;:") + "..."
    if len(text) < 140:
        text = text.rstrip(". ") + ". Practical steps for busy teams."
    return text[:160]


def _build_tags(topic: str, keywords: str, industry: str, category: str) -> list[str]:
    words = [w for w in re.findall(r"[A-Za-z0-9]+", topic) if len(w) > 3 and w.lower() not in STOPWORDS]
    tags = []
    kw_parts = [p.strip() for p in re.split(r"[,;/|]", keywords or "") if p.strip()]
    for part in kw_parts[:2]:
        tags.append(part.lower())
    for w in words[:3]:
        tags.append(w.lower())
    if industry:
        tags.append(industry.lower())
    if category:
        tags.append(category.lower())
    tags.append("business guide")
    seen, out = set(), []
    for t in tags:
        t = t[:40].strip()
        if len(t) > 1 and t.lower() not in seen:
            seen.add(t.lower())
            out.append(t)
    return out[:7]


class Ctx:
    def __init__(self, topic, keywords, tone, length, industry, language):
        self.raw_topic = (topic or "").strip()
        self.topic = self.raw_topic or "growing a modern business"
        self.Topic = _smart_title(self.topic)
        self.keywords = (keywords or "").strip()
        self.keyword = (re.split(r"[,;/|]", self.keywords)[0].strip() if self.keywords else self.topic.lower())
        self.tone = (tone or "professional").strip().lower()
        self.length = (length or "medium").strip().lower()
        if self.length not in LENGTH_PROFILES:
            self.length = "medium"
        self.profile = LENGTH_PROFILES[self.length]
        self.industry = _guess_industry(self.topic, industry)
        self.category = _category_for(self.industry, self.topic)
        self.language = language or "english"
        words = [w for w in re.findall(r"[A-Za-z0-9]+", self.topic) if len(w) > 3 and w.lower() not in STOPWORDS]
        self.subject_word = words[0].lower() if words else "this work"
        seed = int(hashlib.sha256(f"{self.topic}|{self.tone}|{self.industry}".encode("utf-8")).hexdigest()[:8], 16)
        self.rng = random.Random(seed)
        self.tone_line = {
            "casual": "We will keep the language straightforward and practical, without unnecessary jargon.",
            "friendly": "We will keep the language straightforward and practical, without unnecessary jargon.",
            "conversational": "We will keep the language straightforward and practical, without unnecessary jargon.",
            "bold": "We will skip the usual filler and focus on what actually moves the needle.",
            "educational": "Each idea is explained with a clear example so you can apply it right away.",
            "authoritative": "Each recommendation is grounded in how day-to-day operations actually run.",
            "persuasive": "Each section gives you a concrete next step you can act on.",
        }.get(self.tone, "Each section focuses on practical steps you can apply without a large team or a big budget.")

    def s(self, text: str) -> str:
        return text.replace("{topic}", self.topic).replace("{Topic}", self.Topic) \
            .replace("{industry}", self.industry).replace("{keyword}", self.keyword) \
            .replace("{category}", self.category)


def _direct_answer(c: Ctx) -> str:
    return c.s(
        "{Topic} becomes manageable when a {industry} team defines the outcome first, maps the steps it already follows, "
        "assigns one clear owner, and reviews a small set of metrics on a fixed schedule. The aim is a repeatable system "
        "that reduces guesswork, keeps quality consistent, and makes progress easy to see as the work grows."
    )


def _introduction(c: Ctx) -> str:
    hook = c.rng.choice([
        "{Topic} is no longer a side task for {industry} teams - it shapes how work gets planned, delivered and improved.",
        "For {industry} teams, {Topic} sits at the centre of how work gets planned, delivered and improved.",
        "Good {industry} teams treat {Topic} as a core discipline rather than an occasional clean-up exercise.",
    ])
    return c.s(
        f"## Introduction\n\n{hook} When it is handled casually, small gaps turn into missed deadlines, unclear ownership "
        "and decisions based on guesswork. When it is designed well, the same work becomes faster, easier to explain and "
        f"simpler to scale. {c.tone_line}\n\n"
        f"In this guide, we break {c.topic} into practical pieces: what it means in daily operations, the framework that "
        "holds it together, a step-by-step rollout plan, common mistakes to avoid, and the metrics that show whether it "
        "is working. You can read the sections in order or jump straight to the part your team needs most."
    )


def _section_what(c: Ctx) -> str:
    return c.s(
        f"## What {c.Topic} Really Means in Practice\n\n"
        f"In simple terms, {c.topic} is the way a {c.industry} team turns intent into consistent outcomes. It covers the "
        "decisions, handoffs and checks that happen between a request and a finished result. That definition matters "
        "because it shifts the focus from isolated tasks to the whole flow, where most delays and errors actually start.\n\n"
        "### From Tasks to a Repeatable System\n\n"
        "Teams often begin with a list of tasks and a few tools. A stronger approach is to view the work as a chain: "
        "inputs arrive, someone makes decisions, the team executes, and feedback improves the next round. When one link "
        "is weak, the whole chain slows down. Mapping the chain takes less than an hour and immediately shows where "
        "ownership is unclear or where work waits in a queue.\n\n"
        "### Why It Matters for {industry}\n\n"
        "Customers expect quick replies, clear updates and consistent quality. Meanwhile, teams are asked to do more "
        "without adding headcount. A reliable approach to {topic} gives everyone a shared picture of what good looks like, "
        "reduces rework, and makes it easier to train new people because the process lives outside one person's head."
    )


def _section_roadmap(c: Ctx) -> str:
    steps = [
        ("Define the outcome", "Write one sentence describing what a successful result looks like for the customer and the team. Use that sentence to judge every request and every change."),
        ("Map the current flow", "List the steps work takes today, including approvals, handoffs and waiting time. Keep it simple: a whiteboard, a document or a shared board is enough."),
        ("Pick one weak link", "Choose the single biggest delay or source of errors rather than trying to fix everything at once. A small win builds confidence and shows what is possible."),
        ("Assign ownership and a rhythm", "Give one person responsibility for the process and schedule a short weekly review. Ownership prevents small issues from drifting unnoticed."),
        ("Standardise, then improve", "Document the improved steps in a short checklist, share it with the team and review the numbers after a few weeks before making the next change."),
    ]
    body = "\n".join(f"{i + 1}. **{title}.** {detail}" for i, (title, detail) in enumerate(steps))
    return c.s(
        f"## Step-by-Step: How to Get Started with {c.Topic}\n\n"
        "You do not need a large project or a long budget to begin. Start with one workflow, make it visible, and improve "
        "it in small, testable steps. The sequence below works for small teams and growing departments alike.\n\n"
        f"{body}\n\n"
        "Keep the first cycle short - two to four weeks is usually enough to see whether the change is helping. Record "
        "what you changed so you can repeat it or adjust it with evidence instead of memory."
    )


def _section_framework(c: Ctx) -> str:
    return c.s(
        f"## Core Pillars of a Reliable {c.Topic} Framework\n\n"
        "A framework is simply a set of habits that keep the work steady when the week gets busy. Four pillars cover "
        "most of what a team needs, and each one can be introduced gradually.\n\n"
        "### Clear Objectives and Priorities\n\n"
        "Agree on the result that matters most and what the team will deliberately not do. Clear priorities stop work "
        "from being pulled in several directions and make trade-offs easier to explain to customers and colleagues.\n\n"
        "### A Documented Workflow\n\n"
        "Write the steps down in plain language, including who owns each handoff. A short checklist beats a long manual "
        "because people actually use it. Review the document whenever reality changes so it stays trustworthy.\n\n"
        "### The Right Tools Without the Clutter\n\n"
        "Choose tools that match the workflow rather than forcing the workflow to fit a tool. Start with the smallest "
        "set that keeps information in one place, and automate repeatable handoffs before adding anything complicated.\n\n"
        "### Ownership and a Review Rhythm\n\n"
        "Name one accountable owner for the process and set a regular check-in. The review should look at a few numbers, "
        "celebrate what improved and choose one adjustment for the next cycle."
    )


def _section_mistakes(c: Ctx) -> str:
    mistakes = [
        ("Chasing tools before defining the outcome", "A new platform cannot fix an unclear process. Define success first, then choose the tool that supports it."),
        ("Copying another team's playbook without adapting it", "What works in one company depends on its customers, team size and constraints. Borrow ideas, then adjust the steps to fit your reality."),
        ("Leaving ownership vague", "When everyone owns a process, no one does. Give one person the authority and time to keep it working."),
        ("Measuring activity instead of outcomes", "Counting tasks completed can feel productive while delays grow. Track what the customer feels and what the business needs."),
        ("Skipping training and documentation", "A process that lives only in one person's memory breaks when priorities shift. Short notes and a quick walkthrough protect the team from avoidable confusion."),
    ]
    bullets = "\n".join(f"- **{m}.** {fix}" for m, fix in mistakes)
    return c.s(
        f"## Common Mistakes to Avoid\n\n"
        "Most setbacks with {topic} are predictable, and that is good news because predictable problems can be prevented. "
        "Watch for these patterns as your team rolls out changes.\n\n"
        f"{bullets}\n\n"
        "If you notice more than one of these habits, pick the simplest one to correct first. Small corrections tend to "
        "ripple through the rest of the process."
    )


def _section_metrics(c: Ctx) -> str:
    rows = [
        ("Turnaround time", "Shows how long work waits before it is finished", "Start and end timestamps on each request"),
        ("First-time quality", "Reveals how often work needs rework", "Count of completed items without rework"),
        ("Cost per outcome", "Connects effort and spending to results", "Total cost divided by completed outcomes"),
        ("Team adoption", "Confirms the process is used consistently", "Weekly check of steps followed without reminders"),
        ("Customer response", "Captures whether the result is valued", "Replies, repeat requests and feedback themes"),
    ]
    table = "| Metric | What it tells you | How to track it |\n| --- | --- | --- |\n" + "\n".join(
        f"| {m} | {why} | {how} |" for m, why, how in rows
    )
    return c.s(
        f"## How to Measure Progress and Prove Impact\n\n"
        "Measurement does not need a dashboard with dozens of charts. A handful of metrics tracked consistently will tell "
        "you more than a large report nobody reads. Choose a baseline before you change the process so the comparison is fair.\n\n"
        f"{table}\n\n"
        "### A Simple Review Cadence\n\n"
        "Review the numbers once a week in a short meeting and once a month in more depth. Illustrative example: a team "
        "that tracks turnaround time notices requests waiting for approval for two days, adds a simple approval rule, and "
        "sees the wait shrink in the next cycle. The lesson is not the exact number; it is that one visible measure pointed "
        "to one fix. Keep the review focused on decisions rather than reporting."
    )


def _section_tools(c: Ctx) -> str:
    return c.s(
        f"## Choosing Tools and Automation That Fit {c.industry}\n\n"
        "Tools should make the work easier to see and less repetitive. Before comparing features, list the steps you "
        "already mapped and mark which ones are repetitive, error-prone or easy to forget. That list becomes your buying "
        "or building criteria.\n\n"
        "### Start With the Workflow\n\n"
        "Look for a tool that keeps requests, decisions and outcomes in one place. If information is scattered across "
        "spreadsheets and chat threads, the team spends time searching instead of working. A consolidated view also makes "
        "handovers easier when someone is away.\n\n"
        "### Automate Handoffs, Not Judgement\n\n"
        "Automate reminders, status updates and repeating data entry first. Keep human review for decisions that need "
        "context, judgement or a customer conversation. This balance protects quality while removing the boring parts.\n\n"
        "### One Source of Truth\n\n"
        "Agree where the definitive record lives and make sure every update flows back there. Duplicate records create "
        "confusion, especially when two people are working on the same request. A single source of truth saves more time "
        "than most integrations."
    )


def _section_scenarios(c: Ctx) -> str:
    return c.s(
        f"## Practical Scenarios for {c.industry} Teams\n\n"
        "Abstract advice is hard to apply, so consider how {topic} shows up in two common situations. Both are "
        "illustrative examples rather than claims about specific companies.\n\n"
        "### Scenario One: A Small Team With Too Many Handoffs\n\n"
        "A small team handles requests through messages, spreadsheets and a shared inbox. Work stalls because nobody "
        "knows who should act next. The fix is modest: one shared board, a clear owner for each stage and a daily "
        "five-minute check for blocked items. After a week the team can see where requests wait and adjust the flow.\n\n"
        "### Scenario Two: A Growing Business Losing Consistency\n\n"
        "A growing business starts seeing variation in quality because new team members learn by shadowing whoever is "
        "available. Writing a short checklist and recording one training walkthrough gives everyone the same baseline. "
        "A monthly review then focuses on one improvement instead of a long list of complaints.\n\n"
        "In both cases the breakthrough is visibility. Once the work is visible, people can make better decisions about "
        "priorities, workload and tools."
    )


def _section_checklist(c: Ctx) -> str:
    items = [
        "One sentence describing the outcome and audience",
        "A simple map of every step and handoff",
        "A named owner for the process",
        "A short checklist the team can follow without asking",
        "A baseline for the two or three metrics you will watch",
        "A fixed weekly slot for a quick review",
        "A place where the definitive record is stored",
        "A plan for training new team members",
    ]
    bullets = "\n".join(f"- {item}" for item in items)
    return c.s(
        f"## Pre-Launch Checklist for {c.Topic}\n\n"
        "Before rolling out changes to the wider team, walk through this short checklist. It keeps the launch focused "
        "and prevents the most common gaps from appearing later.\n\n"
        f"{bullets}\n\n"
        "Treat the checklist as a living list. If something causes confusion during the first week, add a note to the "
        "process so the next person does not have to solve the same problem again."
    )


def _section_team(c: Ctx) -> str:
    return c.s(
        f"## Bringing Your Team Along\n\n"
        "A process only works when the people doing the work understand why it exists and how they benefit. Introduce "
        "changes with context rather than announcements, and leave room for the team to point out practical problems.\n\n"
        "### Clear Roles Without Overlap\n\n"
        "Describe each role in plain language: what the person receives, what they decide and what they hand over. "
        "Shared responsibility sounds fair but creates hesitation. Clarifying boundaries gives people confidence to act.\n\n"
        "### Training That Fits the Work\n\n"
        "Short walkthroughs during real tasks are more effective than a long session that nobody revisits. Pair a new "
        "team member with a simple checklist and ask them to note anything confusing; their fresh eyes often find gaps "
        "the original team has stopped noticing.\n\n"
        "### Make Feedback Safe and Routine\n\n"
        "Ask for feedback at the end of the first few weeks and act on the small suggestions you can implement quickly. "
        "When people see their input shaping the process, adoption improves and problems surface earlier."
    )


def _section_daily(c: Ctx) -> str:
    return c.s(
        f"## How {c.Topic} Works Day to Day\n\n"
        "A process becomes reliable when it fits the natural rhythm of the week instead of becoming an extra project "
        "on top of everything else. Define a light daily habit, a weekly review and a monthly reset.\n\n"
        "### Daily Rhythm\n\n"
        "At the start of the day, check what is waiting, what is blocked and who needs help. Keep the check short and "
        "focused on exceptions rather than reading every update. If something is stuck, assign a next action before "
        "the day moves on.\n\n"
        "### Weekly Review\n\n"
        "Once a week, look at the few metrics you track and pick one improvement. Share what changed with the team so "
        "everyone sees the reason behind adjustments. Review what worked as carefully as what went wrong.\n\n"
        "### Monthly Reset\n\n"
        "Each month, step back and ask whether the process still matches current priorities. Remove steps that no longer "
        "add value, update the checklist and confirm that ownership is still clear."
    )


def _section_budget(c: Ctx) -> str:
    return c.s(
        f"## Budgeting and Resource Planning Without Guesswork\n\n"
        "Good planning does not require a complicated spreadsheet. It requires an honest view of the time, people and "
        "tools involved, and a simple way to compare cost with the outcome you expect.\n\n"
        "### Count the Work Before Adding Tools\n\n"
        "List the tasks involved and estimate how often each one happens. This makes the real cost visible and often "
        "reveals that a small change in the workflow saves more than a new subscription would.\n\n"
        "### Start Small and Measure Payback\n\n"
        "Fund the smallest change that can prove value, then expand based on evidence. If the change saves time or "
        "improves quality, the case for additional investment becomes much easier to explain to stakeholders.\n\n"
        "### Protect Your Margins\n\n"
        "Avoid locking the team into long contracts before the workflow is stable. Flexible tools and clear ownership "
        "keep the business adaptable when priorities or volumes change."
    )


def _section_risk(c: Ctx) -> str:
    return c.s(
        f"## Quality, Risk and Compliance Guardrails\n\n"
        "Strong processes include guardrails that catch problems early without slowing the team down. The right level "
        "of control depends on your industry, but the principles stay consistent.\n\n"
        "### Practical Checks at Key Points\n\n"
        "Place checks where errors are costly or hard to fix later, such as before sending work to a customer or "
        "finalising a record. A short checklist at two or three points is usually enough to prevent most rework.\n\n"
        "### Clear Access and Approvals\n\n"
        "Decide who can approve changes and what evidence they need. Shared inboxes and shared accounts can save time, "
        "but they make accountability harder. Use individual access with clear permissions where it matters.\n\n"
        "### Keep a Simple Audit Trail\n\n"
        "Record what changed, who changed it and why for important steps. This helps during reviews, handovers and "
        "customer questions. The record should be a natural by-product of the workflow, not a separate task."
    )


def _section_partners(c: Ctx) -> str:
    return c.s(
        f"## Working With Partners and Customers\n\n"
        "{Topic} rarely stays inside one team. Customers, suppliers and partners need clear expectations about what "
        "happens next, who is responsible and when updates will arrive.\n\n"
        "### Set Expectations Early\n\n"
        "Share the steps and timeframes at the start of a request so nobody has to chase for updates. A short summary "
        "of what happens next reduces uncertainty and cuts down on follow-up messages.\n\n"
        "### Keep Communication Specific\n\n"
        "Use clear status labels and plain language instead of internal jargon. When something changes, explain what "
        "changed and what it means for the other person. Specific updates build trust faster than frequent vague ones.\n\n"
        "### Close the Loop\n\n"
        "After completing a request, ask for quick feedback and note patterns. Repeated comments point to a process "
        "improvement; one-off issues can be handled directly. Closing the loop shows customers that their experience "
        "is part of how you improve."
    )


def _section_future(c: Ctx) -> str:
    return c.s(
        f"## What to Prepare for Next\n\n"
        "Customer expectations and tools keep changing, so the goal is not a perfect process frozen in place. The goal "
        "is a process your team can adjust quickly without losing quality or visibility.\n\n"
        "### Keep Data Portable\n\n"
        "Store important records in a format the business can export and understand. Portability protects you if a "
        "provider changes pricing, features or support levels, and it makes analysis easier.\n\n"
        "### Make Improvement a Habit\n\n"
        "A team that reviews results regularly and tests one change at a time will outpace a team waiting for a major "
        "overhaul. Small experiments lower risk and build confidence.\n\n"
        "### Invest in Clear Documentation\n\n"
        "As the business grows, documentation becomes a multiplier: new people become productive faster and fewer "
        "answers depend on interrupting senior colleagues. Keep documents short, current and easy to find."
    )


def _section_faq(c: Ctx) -> str:
    qa = [
        (f"What is the first step to get started with {c.topic}?",
         "Start by writing one sentence that defines a successful outcome and identifying one workflow to improve. A narrow, clear starting point makes it much easier to see what works and adjust before rolling the change out more widely."),
        (f"How long does it take to see results from {c.topic}?",
         "Most teams see practical improvements within the first two to four weeks because visibility and ownership improve immediately. Lasting results depend on reviewing the numbers regularly and fixing one weak step at a time."),
        (f"Do small {c.industry} businesses need a dedicated tool for {c.topic}?",
         "Not always. A clear checklist and a shared place for records often deliver the first gains. Add a dedicated tool once you know which steps are repetitive or error-prone, so the tool reinforces the workflow instead of complicating it."),
        (f"How do you keep {c.topic} from becoming too complicated?",
         "Limit the process to the steps that directly affect quality, speed or cost, and document it in plain language. Review it regularly and remove anything that no longer adds value so the process stays useful."),
        (f"What should a team track first?",
         "Pick two or three measures tied to outcomes: turnaround time, first-time quality and customer response are a practical starting set. Track them consistently on a simple schedule before adding more metrics."),
    ]
    use = qa[: c.profile["faq"]]
    parts = ["## Frequently Asked Questions"]
    for q, a in use:
        parts.append(f"### {q}\n\n{a}")
    return "\n\n".join(parts)


def _conclusion(c: Ctx) -> str:
    return c.s(
        "## Conclusion\n\n"
        f"Getting {c.topic} right is less about buying a new platform and more about clarity: a defined outcome, a "
        "visible workflow, clear ownership and a regular review. Start with one workflow, make it easy enough for the "
        "whole team to follow, and improve it one step at a time based on what the numbers show.\n\n"
        "If you would like help mapping these steps to your own operations, reach out to our team and we will walk "
        "through a practical starting point for your business."
    )


SECTION_ORDER = [
    _section_what, _section_roadmap, _section_framework, _section_mistakes,
    _section_metrics, _section_tools, _section_scenarios, _section_checklist,
    _section_team, _section_daily, _section_budget, _section_risk, _section_future,
]


def compose_blog(topic: str, keywords: str = "", tone: str = "professional",
                 length: str = "medium", industry: str = "", language: str = "english") -> dict:
    c = Ctx(topic, keywords, tone, length, industry, language)
    wanted = c.profile["sections"]
    # For the short format, keep mistakes ahead of the framework for a better arc.
    order = list(SECTION_ORDER)
    if c.length == "short":
        order = [_section_what, _section_roadmap, _section_mistakes]
    chosen = order[:wanted]
    while len(chosen) < wanted and len(chosen) < len(order):
        # Extra-long: add the remaining sections.
        chosen.append(order[len(chosen)])

    parts = [_direct_answer(c), _introduction(c)]
    parts.extend(fn(c) for fn in chosen)
    parts.append(_section_faq(c))
    parts.append(_conclusion(c))
    content = "\n\n".join(parts)

    # Safety net: if a very long preset is still short, add a concise takeaway list.
    if count_words(content) < c.profile["min_words"]:
        takeaway = c.s(
            "## Key Takeaways\n\n"
            "- Define the outcome in one clear sentence before choosing tools or tasks.\n"
            "- Map the current workflow and improve the single biggest bottleneck first.\n"
            "- Give one person ownership and review a small set of metrics every week.\n"
            "- Document the steps in a short checklist the whole team can follow.\n"
            "- Improve one step at a time and remove anything that no longer adds value."
        )
        content = content.replace("## Frequently Asked Questions", takeaway + "\n\n## Frequently Asked Questions", 1)

    title = _build_title(c.topic, c.industry)
    excerpt = _build_excerpt(c.topic, c.industry)
    tags = _build_tags(c.topic, keywords, c.industry, c.category)
    return {
        "title": title,
        "slug": _slugify(title or c.topic),
        "excerpt": excerpt,
        "content": content,
        "tags": tags,
        "category": c.category,
        "source": "offline-composer",
    }
