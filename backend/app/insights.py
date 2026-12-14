import json
import logging
import os
from collections import Counter

import httpx

from app.catalog import SKILL_LABELS
from app.models import SessionUpdate

logger = logging.getLogger("udaan")


def build_whatsapp(text: str) -> str:
    return (
        "Udaan facilitators\n\n"
        f"{text.strip()}\n\n"
        "Please use this in this week’s sessions at all centres.\n"
        "— Priya Sharma, Programme Coordinator"
    )


def _human_join(names: list[str]) -> str:
    if len(names) <= 1:
        return names[0] if names else ""
    if len(names) == 2:
        return f"{names[0]} and {names[1]}"
    return ", ".join(names[:-1]) + ", and " + names[-1]


def fallback_insight(sessions: list[SessionUpdate]) -> dict:
    if not sessions:
        return {
            "text": "No session notes have been recorded yet, so there is no pattern to read.",
            "confidence_note": "There is not enough evidence to suggest a focus.",
            "source_ids": [],
        }

    tagged = [session for session in sessions if session.skill_tag]
    counts = Counter(session.skill_tag for session in tagged)
    ranked_tags = counts.most_common()
    top_tag = ranked_tags[0][0] if ranked_tags else None
    tied = len(ranked_tags) > 1 and ranked_tags[0][1] == ranked_tags[1][1]
    present = [session.children_present for session in sessions]
    average = round(sum(present) / len(present))
    low = min(present)
    high = max(present)

    if tied:
        labels = _human_join([SKILL_LABELS[tag].lower() for tag, _count in ranked_tags])
        text = (
            f"Attendance has stayed in a similar range, about {low} to {high} children a session, "
            f"with an average of {average}. "
            f"The notes mention {labels}, and no single theme is ahead of the others. "
            "There is not a learning check to say which one matters most."
        )
    elif top_tag == "letter_sound_bd":
        by_centre = Counter(session.centre.name for session in sessions if session.skill_tag == top_tag)
        ranked = [name for name, _count in by_centre.most_common()]
        if len(ranked) == 1:
            where = ranked[0]
        else:
            where = f"{ranked[0]} most often, and also at {_human_join(ranked[1:])}"
        word_checks = sum(1 for session in sessions if session.skill_tag == "word_reading")
        text = (
            f"Attendance has stayed in a similar range, about {low} to {high} children a session, "
            f"with an average of {average}. "
            f"Notes mention children confusing the letters b and d, at {where}. "
        )
        if word_checks == 0:
            text += "No simple word-reading check has been recorded. "
        elif word_checks == 1:
            text += "Only one note mentions a word-reading check. "
        else:
            text += "Word-reading checks are still uncommon in the notes. "
        text += "A short period of letter practice may be worth setting as the next focus."
    else:
        label = SKILL_LABELS.get(top_tag, "a repeated theme") if top_tag else "no single skill"
        text = (
            f"Attendance has stayed in a similar range, about {low} to {high} children a session. "
            f"The notes most often mention {label.lower() if top_tag else 'everyday session detail'}. "
            "There is not a second source, such as a learning check, to confirm the pattern."
        )

    source_ids = [
        session.id
        for session in sorted(sessions, key=lambda item: item.session_date, reverse=True)
        if top_tag and session.skill_tag == top_tag
    ][:4]

    return {
        "text": text,
        "confidence_note": (
            "This reading is based on facilitator notes, not on a learning assessment. "
            "Evidence about whether children can read words is limited."
        ),
        "source_ids": source_ids,
    }


def _extract_json(raw: str) -> dict:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1]
        cleaned = cleaned.rsplit("```", 1)[0]
    return json.loads(cleaned)


def _call_gemini(prompt: str, timeout: float) -> dict | None:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        logger.info("Gemini key is not loaded; using the notes-only briefing")
        return None
    model = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview").strip() or "gemini-3-flash-preview"
    logger.info("Calling Gemini model %s", model)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }
    with httpx.Client(timeout=timeout) as client:
        response = client.post(
            url,
            headers={"x-goog-api-key": key, "Content-Type": "application/json"},
            json=body,
        )
        response.raise_for_status()
        payload = response.json()
    candidates = payload.get("candidates") or []
    if not candidates:
        return None
    parts = candidates[0].get("content", {}).get("parts") or []
    if not parts or "text" not in parts[0]:
        return None
    return _extract_json(parts[0]["text"])


def generate_insight(sessions: list[SessionUpdate]) -> tuple[dict, str]:
    fallback = fallback_insight(sessions)
    notes = [
        {
            "id": session.id,
            "centre": session.centre.name,
            "date": session.session_date.isoformat(),
            "children_present": session.children_present,
            "observation": session.observation,
            "skill_tag": session.skill_tag,
        }
        for session in sessions
    ]
    prompt = (
        "You assist a programme coordinator at Udaan Learning Clubs, a small NGO that runs "
        "after-school reading and numeracy clubs. Write one plain-language briefing from these "
        "facilitator notes.\n\n"
        "Rules:\n"
        "- Write 2 to 4 sentences.\n"
        "- Describe only what the notes show.\n"
        "- Do not claim that learning improved, or that the programme caused a result.\n"
        "- If word-reading checks or other outcome notes are scarce, say that the evidence is limited.\n"
        "- Name a centre only when the notes support it.\n"
        "- confidence_note is one sentence on how strong the evidence is.\n"
        "- source_ids are the session id numbers you actually used. Include 2 to 4 ids.\n\n"
        'Return JSON only: {"insight": "...", "confidence_note": "...", "source_ids": [1, 2]}\n\n'
        f"Session notes:\n{json.dumps(notes, ensure_ascii=False)}"
    )
    try:
        parsed = _call_gemini(prompt, timeout=12)
    except Exception:
        logger.exception("Insight request failed")
        return fallback, "fallback"
    if not parsed or not str(parsed.get("insight", "")).strip():
        return fallback, "fallback"

    valid_ids = {session.id for session in sessions}
    source_ids = []
    for item in parsed.get("source_ids") or []:
        try:
            value = int(item)
        except (TypeError, ValueError):
            continue
        if value in valid_ids and value not in source_ids:
            source_ids.append(value)
    source_ids = source_ids[:4]
    if not source_ids:
        source_ids = fallback["source_ids"]
    return (
        {
            "text": str(parsed["insight"]).strip(),
            "confidence_note": str(parsed.get("confidence_note") or fallback["confidence_note"]).strip(),
            "source_ids": source_ids,
        },
        "model",
    )


def generate_centre_briefings(grouped: dict[str, list[SessionUpdate]]) -> dict[str, tuple[dict, str]]:
    results: dict[str, tuple[dict, str]] = {}
    notes = []
    for centre_name, sessions in grouped.items():
        for session in sessions:
            notes.append(
                {
                    "id": session.id,
                    "centre": centre_name,
                    "date": session.session_date.isoformat(),
                    "children_present": session.children_present,
                    "observation": session.observation,
                    "skill_tag": session.skill_tag,
                }
            )
    prompt = (
        "You assist a programme coordinator at Udaan Learning Clubs. "
        "Write a separate briefing for each centre. Do not blend centres into one pattern.\n\n"
        "Rules for every centre:\n"
        "- 2 to 3 sentences about that centre only.\n"
        "- Describe only what that centre’s notes show.\n"
        "- Do not claim that learning improved, or that the programme caused a result.\n"
        "- If the notes are thin, say so in confidence_note.\n"
        "- source_ids are session ids from that centre only. Use 1 to 4 ids.\n\n"
        'Return JSON only: {"centres": [{"centre_name": "", "insight": "", "confidence_note": "", "source_ids": [1]}]}\n\n'
        f"Session notes:\n{json.dumps(notes, ensure_ascii=False)}"
    )
    parsed = None
    try:
        parsed = _call_gemini(prompt, timeout=20)
    except Exception:
        logger.exception("Centre briefing request failed")

    by_name = {}
    if parsed and isinstance(parsed.get("centres"), list):
        for item in parsed["centres"]:
            if isinstance(item, dict) and item.get("centre_name"):
                by_name[str(item["centre_name"]).strip().casefold()] = item

    for centre_name, sessions in grouped.items():
        fallback = fallback_insight(sessions)
        item = by_name.get(centre_name.casefold())
        valid_ids = {session.id for session in sessions}
        if not item or not str(item.get("insight", "")).strip():
            results[centre_name] = (fallback, "fallback")
            continue
        source_ids = []
        for raw in item.get("source_ids") or []:
            try:
                value = int(raw)
            except (TypeError, ValueError):
                continue
            if value in valid_ids and value not in source_ids:
                source_ids.append(value)
        results[centre_name] = (
            {
                "text": str(item["insight"]).strip(),
                "confidence_note": str(item.get("confidence_note") or fallback["confidence_note"]).strip(),
                "source_ids": (source_ids or fallback["source_ids"])[:4],
            },
            "model",
        )
    return results


def suggest_next_focus(goal: str, briefings: list[tuple[str, str]]) -> tuple[str, str]:
    lines = "\n".join(f"{name}: {text}" for name, text in briefings)
    prompt = (
        "Suggest one next focus for the facilitators of Udaan Learning Clubs.\n"
        "The coordinator will read your suggestion and may rewrite it. Do not address the facilitators as if the message is already sent.\n"
        "Use the programme goal and the separate centre briefings. One short paragraph, plain language.\n"
        "Do not claim that learning has already improved. If centres differ, say what each should emphasise.\n"
        'Return JSON only: {"focus": ""}\n\n'
        f"Programme goal:\n{goal}\n\nCentre briefings:\n{lines}"
    )
    try:
        parsed = _call_gemini(prompt, timeout=12)
    except Exception:
        logger.exception("Focus suggestion request failed")
        parsed = None
    if parsed and str(parsed.get("focus", "")).strip():
        return str(parsed["focus"]).strip(), "model"

    pieces = []
    for name, text in briefings:
        lowered = text.lower()
        if "b and d" in lowered:
            pieces.append(f"{name} to spend the opening minutes on b and d")
        elif "count" in lowered:
            pieces.append(f"{name} to keep a short counting game with real objects")
        elif "word" in lowered:
            pieces.append(f"{name} to stay with a few short words the children can already sound out")
        else:
            pieces.append(f"{name} to repeat the step their latest notes describe")
    text = "This week, ask " + _human_join(pieces) + "."
    return text, "fallback"


def advise_centre(goal: str, centre_name: str, focus_text: str, sessions: list[SessionUpdate]) -> tuple[list[str], str]:
    notes = [
        {
            "date": session.session_date.isoformat(),
            "children_present": session.children_present,
            "observation": session.observation,
            "skill_tag": session.skill_tag,
        }
        for session in sessions[:8]
    ]
    prompt = (
        "Write two short advisory teaching suggestions for one facilitator.\n"
        f"Centre: {centre_name}\n"
        f"Programme goal:\n{goal}\n"
        f"Focus set by the coordinator:\n{focus_text}\n"
        "Use this centre’s notes only. Suggest what to try with the children so this focus can be practised.\n"
        "The facilitator decides. Do not promise improvement. Under 45 words each.\n"
        'Return JSON only: {"suggestions": ["", ""]}\n\n'
        f"Notes:\n{json.dumps(notes, ensure_ascii=False)}"
    )
    try:
        parsed = _call_gemini(prompt, timeout=12)
    except Exception:
        logger.exception("Facilitator advice request failed")
        parsed = None
    if parsed and isinstance(parsed.get("suggestions"), list):
        cleaned = [str(item).strip() for item in parsed["suggestions"] if str(item).strip()][:2]
        if len(cleaned) >= 1:
            return cleaned, "model"

    from app.catalog import SUGGESTIONS

    tag = None
    counts = Counter(session.skill_tag for session in sessions if session.skill_tag)
    if counts:
        tag = counts.most_common(1)[0][0]
    bank = SUGGESTIONS.get(tag or "letter_sound_bd", SUGGESTIONS["other"])[:2]
    return bank, "fallback"


def polish_suggestions(bank: list[str], observation: str | None) -> list[str] | None:
    if not observation or not os.getenv("GEMINI_API_KEY", "").strip():
        return None
    prompt = (
        "Rewrite these two teaching suggestions so they fit the facilitator’s latest note. "
        "Keep the same method. Do not invent a new activity. "
        "Stay under 45 words each. Do not promise that children will improve. "
        "The facilitator remains the decision-maker.\n\n"
        f"Latest note: {observation}\n\n"
        f"Suggestions:\n1. {bank[0]}\n2. {bank[1]}\n\n"
        'Return JSON only: {"suggestions": ["...", "..."]}'
    )
    try:
        parsed = _call_gemini(prompt, timeout=8)
    except Exception:
        logger.exception("Suggestion wording request failed")
        return None
    if not parsed:
        return None
    rewritten = parsed.get("suggestions") or []
    if not isinstance(rewritten, list) or len(rewritten) < 2:
        return None
    cleaned = [str(item).strip() for item in rewritten[:2]]
    if any(not item for item in cleaned):
        return None
    return cleaned
