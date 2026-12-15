"""Optional self-hosted LLM client for the AINOS Content Studio.

No paid API is used here. When CONTENT_STUDIO_LLM_URL points at a local
model server (Ollama, llama.cpp server or any OpenAI-compatible endpoint),
captions and articles are written by that open-source model. When the
variable is unset or the local model is unreachable, callers fall back to the
offline editorial composer in this service.
"""

import json
import os
import re
import requests


def _env(name: str, default: str = "") -> str:
    return (os.environ.get(name) or default).strip()


def is_configured() -> bool:
    return bool(_env("CONTENT_STUDIO_LLM_URL"))


def model_name() -> str:
    return _env("CONTENT_STUDIO_LLM_MODEL", "llama3.2:3b")


def _endpoint() -> tuple[str, str]:
    """Return (mode, url). mode is 'openai' or 'ollama'."""
    base = _env("CONTENT_STUDIO_LLM_URL").rstrip("/")
    if base.endswith("/chat/completions"):
        return "openai", base
    if base.endswith("/v1") or "/v1/" in base:
        return "openai", base + "/chat/completions"
    return "ollama", base + "/api/chat"


def chat(system_prompt: str, user_prompt: str, json_mode: bool = False, timeout: int | None = None) -> str | None:
    """Ask the configured local model for a completion. Returns None on failure."""
    if not is_configured():
        return None

    mode, url = _endpoint()
    model = model_name()
    if timeout is None:
        try:
            timeout = int(_env("CONTENT_STUDIO_LLM_TIMEOUT", "150"))
        except ValueError:
            timeout = 150

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
    key = _env("CONTENT_STUDIO_LLM_KEY")
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"

    if mode == "openai":
        payload = {
            "model": model,
            "messages": messages,
            "temperature": 0.6,
            "max_tokens": 2600,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}
        try:
            res = requests.post(url, headers=headers, json=payload, timeout=timeout)
            if res.status_code in (400, 422) and json_mode:
                # Some local servers reject response_format - retry without it.
                payload.pop("response_format", None)
                res = requests.post(url, headers=headers, json=payload, timeout=timeout)
            if not res.ok:
                print(f"[llm] {url} answered HTTP {res.status_code}: {res.text[:200]}")
                return None
            data = res.json()
            content = (data.get("choices") or [{}])[0].get("message", {}).get("content")
            return content.strip() if isinstance(content, str) and content.strip() else None
        except requests.RequestException as exc:
            print(f"[llm] OpenAI-compatible request failed: {exc}")
            return None

    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "options": {"temperature": 0.6, "num_predict": 2600},
    }
    if json_mode:
        payload["format"] = "json"
    try:
        res = requests.post(url, headers=headers, json=payload, timeout=timeout)
        if not res.ok:
            print(f"[llm] {url} answered HTTP {res.status_code}: {res.text[:200]}")
            return None
        data = res.json()
        content = (data.get("message") or {}).get("content")
        return content.strip() if isinstance(content, str) and content.strip() else None
    except requests.RequestException as exc:
        print(f"[llm] Ollama request failed: {exc}")
        return None


def parse_json_object(raw: str | None) -> dict | None:
    """Loosely parse a JSON object returned by a model."""
    if not raw:
        return None
    text = re.sub(r"```(?:json)?", "", raw, flags=re.IGNORECASE).strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except (ValueError, TypeError):
        pass
    start = text.find("{")
    if start == -1:
        return None
    depth = 0
    in_string = False
    escaped = False
    for i in range(start, len(text)):
        ch = text[i]
        if escaped:
            escaped = False
            continue
        if ch == "\\":
            escaped = True
            continue
        if ch == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                try:
                    parsed = json.loads(text[start:i + 1])
                    return parsed if isinstance(parsed, dict) else None
                except (ValueError, TypeError):
                    return None
    return None
