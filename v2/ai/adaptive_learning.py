
import json
import re

from ai.llm_client import generate_response
from utils.scoring import evaluate_answer


def _parse_json(response: str) -> dict:
    """Safely parse a JSON object returned by the AI provider."""

    if not isinstance(response, str) or not response.strip():
        raise ValueError("AI returned an empty response.")

    cleaned = response.strip()

    cleaned = re.sub(
        r"^```(?:json)?\s*",
        "",
        cleaned,
        flags=re.IGNORECASE
    )
    cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        result = json.loads(cleaned)
    except json.JSONDecodeError as error:
        raise ValueError("AI returned invalid JSON.") from error

    if not isinstance(result, dict):
        raise ValueError("AI response must be a JSON object.")

    return result


def _validate_language(language: str):
    if language not in ("English", "Hindi"):
        raise ValueError("Language must be English or Hindi.")


def identify_weakness(
    topic: str,
    core_concept: str,
    question: str,
    student_answer: str,
    evaluation: dict,
    language: str = "English"
) -> dict:
    """Identify one evidence-based weakness."""

    _validate_language(language)

    prompt = f"""
You are a rigorous academic learning diagnostician.

Identify the most important specific weakness in the student's
understanding based strictly on the supplied evidence.

TOPIC: {topic}
CORE CONCEPT: {core_concept}
QUESTION: {question}
STUDENT ANSWER: {student_answer}

EVALUATION:
{json.dumps(evaluation, ensure_ascii=False)}

RULES:
- Do not invent mistakes.
- Distinguish a misconception from an incomplete explanation.
- Do not assume an answer is wrong merely because it is brief.
- If the answer demonstrates sufficient understanding, report no weakness.
- Identify only one important weakness.
- Support the diagnosis using evidence from the student's answer.
- Do not reveal a complete model answer.
- Do not penalize valid alternative explanations.

LANGUAGE:
- Write every explanatory field in {language}.
- If Hindi is selected, use natural Hindi in Devanagari script.
- Retain standard English technical terms when appropriate.
- Never switch the explanation language to English merely because
  the question contains English terminology.

Return only valid JSON:

{{
    "has_weakness": true,
    "weakness": "Specific weakness",
    "evidence": "Evidence from the answer",
    "correction_goal": "What the student needs to understand"
}}
"""

    result = _parse_json(generate_response(prompt))

    if not isinstance(result.get("has_weakness"), bool):
        raise ValueError("Invalid weakness diagnosis.")

    for field in ("weakness", "evidence", "correction_goal"):
        if not isinstance(result.get(field), str):
            raise ValueError(f"Invalid diagnosis field: {field}")

    if result["has_weakness"]:
        if not all(
            result[field].strip()
            for field in ("weakness", "evidence", "correction_goal")
        ):
            raise ValueError("Incomplete weakness diagnosis.")

    return result


def generate_progressive_hint(
    question: str,
    student_answer: str,
    weakness: dict,
    previous_hints: list,
    retry_number: int,
    language: str = "English"
) -> str:
    """Generate progressively more specific hints."""

    _validate_language(language)

    if retry_number not in (1, 2, 3):
        raise ValueError("Retry number must be between 1 and 3.")

    if not isinstance(previous_hints, list):
        raise ValueError("previous_hints must be a list.")

    prompt = f"""
You are an academically rigorous tutor.

Help the student correct one specific misunderstanding.

QUESTION:
{question}

STUDENT'S LATEST ANSWER:
{student_answer}

IDENTIFIED WEAKNESS:
{json.dumps(weakness, ensure_ascii=False)}

PREVIOUS HINTS:
{json.dumps(previous_hints, ensure_ascii=False)}

CURRENT RETRY: {retry_number} of 3

HINT PROGRESSION:

Retry 1:
Give a conceptual direction without revealing the answer.

Retry 2:
Give a more specific explanation or identify the relevant
reasoning step.

Retry 3:
Give a strong scaffold that helps the student identify
the correction, but still let them formulate the answer.

RULES:
- Each hint must add new useful information.
- Never repeat or simply rephrase a previous hint.
- Address only the identified weakness.
- Do not contradict technically correct parts of the answer.
- Do not reveal the complete answer.
- Keep the hint concise.
- Write in {language}.
- For Hindi, use natural Hindi in Devanagari script.
- Retain standard English technical terms when useful.

Return only valid JSON:

{{
    "hint": "Your hint",
    "new_guidance": "What additional guidance this hint provides"
}}
"""

    result = _parse_json(generate_response(prompt))

    hint = result.get("hint")
    new_guidance = result.get("new_guidance")

    if not isinstance(hint, str) or not hint.strip():
        raise ValueError("AI returned an invalid hint.")

    if not isinstance(new_guidance, str) or not new_guidance.strip():
        raise ValueError("AI did not explain the new guidance.")

    normalized_hint = " ".join(hint.lower().split())

    for previous_hint in previous_hints:
        normalized_previous = " ".join(
            str(previous_hint).lower().split()
        )

        if normalized_hint == normalized_previous:
            raise ValueError("AI repeated a previous hint.")

    return hint.strip()


def evaluate_retry(
    topic: str,
    core_concept: str,
    question: str,
    answer: str,
    language: str = "English"
) -> dict:
    """Evaluate a retry using the existing scoring system."""

    _validate_language(language)

    if not answer or not answer.strip():
        raise ValueError("Student answer cannot be empty.")

    result = evaluate_answer(
        topic=topic,
        core_concept=core_concept,
        question=question,
        answer=answer,
        language=language
    )

    if not isinstance(result, dict):
        raise ValueError("Invalid evaluation result.")

    if "total_score" not in result:
        raise ValueError("Evaluation is missing total_score.")

    return result

def evaluate_correction_understanding(
    question: str,
    answer: str,
    weakness: dict,
    evaluation: dict,
    language: str = "English"
) -> dict:
    _validate_language(language)

    prompt = f"""
You are a strict academic evaluator.

Determine whether the student's answer demonstrates correction
of the SPECIFIC diagnosed weakness.

QUESTION:
{question}

DIAGNOSED WEAKNESS:
{weakness.get("weakness", "")}

CORRECTION GOAL:
{weakness.get("correction_goal", "")}

STUDENT'S ANSWER:
{answer}

SCORING EVALUATION:
{json.dumps(evaluation, ensure_ascii=False)}

RULES:
1. Do not use the numeric score as the sole criterion.
2. Check whether the specific weakness has actually been corrected.
3. Unrelated strengths do not prove correction.
4. Vague statements are not sufficient evidence.
5. Accept scientifically valid equivalent explanations.
6. If evidence is insufficient or uncertain, return false.
7. Do not invent evidence.

OUTPUT LANGUAGE: {language}

If the language is Hindi, write naturally in Devanagari.
Keep standard technical terms in English where appropriate.

Return ONLY valid JSON:
{{
    "demonstrates_understanding": true,
    "evidence": "Specific evidence from the student's answer",
    "remaining_issue": "Remaining misunderstanding, or empty string"
}}
"""

    result = _parse_json(generate_response(prompt))

    if not isinstance(result.get("demonstrates_understanding"), bool):
        raise ValueError("Invalid correction evaluation result")

    if not isinstance(result.get("evidence"), str):
        raise ValueError("Missing correction evidence")

    if not isinstance(result.get("remaining_issue"), str):
        raise ValueError("Missing remaining issue")

    return result