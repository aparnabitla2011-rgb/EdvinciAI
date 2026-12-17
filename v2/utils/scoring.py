
import json
import re

from ai.llm_client import generate_response


def evaluate_answer(
    topic: str,
    core_concept: str,
    question: str,
    answer: str,
    language: str = "English"
) -> dict:
    """
    Evaluate a student's answer using AI.

    Returns scores, evidence-based explanations and detailed feedback.
    """

    if not answer or not answer.strip():
        raise ValueError("Answer cannot be empty.")

    if language not in ["English", "Hindi"]:
        raise ValueError("Language must be English or Hindi.")

    prompt = f"""
You are a strict, fair and technically accurate college professor.

Your task is to evaluate the student's actual understanding,
reasoning and ability to apply knowledge to the specific question.

You must evaluate accurately, not simply generate encouraging feedback.

TOPIC: {topic}
CORE CONCEPT: {core_concept}

QUESTION:
{question}

STUDENT ANSWER:
{answer}

LANGUAGE: {language}

EVALUATION DIMENSIONS:

1. Concept understanding (0-25)
2. Reasoning (0-25)
3. Application (0-25)
4. Accuracy (0-25)

IMPORTANT EVALUATION RULES:

1. UNDERSTAND THE QUESTION FIRST

- Read the complete question.
- Identify every explicit requirement.
- Determine what knowledge and operations are necessary.
- Evaluate only against the actual requirements.
- Do not introduce additional requirements that the question
  never asked for.
- Accept technically valid alternative approaches.

2. CONCEPT UNDERSTANDING (0-25)

- Evaluate genuine conceptual understanding.
- Distinguish memorization from understanding.
- Identify whether the student understands why a method works.
- Do not confuse a correct conclusion with a complete explanation.

3. REASONING (0-25)

- Check whether the student's logical steps are valid.
- Verify that conclusions follow from the explanation.
- Identify contradictions and unsupported assumptions.
- Do not penalize concise reasoning when it is sufficient.

4. APPLICATION (0-25)

- Check whether the student applies the concept to the
  particular situation.
- Verify whether all requested tasks are addressed.
- Evaluate algorithms, examples and practical decisions.
- Do not reward irrelevant technical terminology.

5. ACCURACY (0-25)

- Verify technical statements, calculations, algorithms,
  complexity analysis and conclusions.
- Check whether code is syntactically and logically correct.
- Never invent expected results or missing requirements.
- If the question contains ambiguity, acknowledge it.
- Do not present uncertain claims as established facts.

6. TECHNICAL CONSISTENCY

Before writing feedback, independently verify the relevant
academic facts.

Examples:

- BFS explores nodes level by level.
- DFS explores a branch deeply before backtracking.
- BFS finds shortest-path distances in unweighted graphs.
- Graph traversal requires appropriate visited-node handling.
- A decision-tree classifier normally follows the feature-based
  path from root to leaf for a given input.
- Tree exploration and actual prediction are different tasks.

These are examples, not assumptions that every question
must concern these topics.

Do not blindly apply these examples to unrelated questions.

7. MISCONCEPTION DETECTION

- Identify actual conceptual misunderstandings.
- Do not label incomplete explanations as misconceptions
  unless there is evidence of misunderstanding.
- Distinguish a factual error from a missing explanation.
- Use "None identified" when appropriate.
- If the answer provides insufficient evidence, say so.

8. FEEDBACK QUALITY

Feedback must contain:

- What the student did correctly.
- Specific errors, if any.
- Important missing requirements, if any.
- Why those issues matter academically.

Never:
- Claim that the student omitted something they answered.
- Recommend correcting something that is already correct.
- Invent technical errors.
- Repeat generic advice unrelated to the question.
- Contradict the student's actual answer.

9. SUGGESTIONS MUST BE VALID

Before recommending an improvement:

- Verify that the suggested correction is technically correct.
- Check whether the student already included that point.
- Check whether the question actually requires it.
- Distinguish necessary corrections from optional refinements.
- Do not suggest an alternative that introduces a new error.

If the answer is already correct, recommend a meaningful
optional improvement or state that no major correction is needed.

10. FAIR SCORING

- Award partial credit for correct reasoning.
- Do not award full marks merely for correct keywords.
- Do not give zero when meaningful correct work is present.
- Deduct marks only for identifiable academic weaknesses.
- Make the four dimension scores consistent with the evidence.
- Do not artificially lower scores to create improvement areas.
- Do not artificially inflate scores to encourage the student.

11. EVIDENCE-BASED SCORE EXPLANATIONS

For every dimension, explain the awarded score using
specific evidence from the student's answer.

Concept understanding:
Identify the concepts understood or misunderstood.

Reasoning:
Identify valid or invalid logical steps.

Application:
Identify which actual requirements were addressed.

Accuracy:
Identify specific correct or incorrect statements,
calculations, operations or code.

Each explanation must justify its score.

12. FINAL SELF-CHECK

Before returning the result, verify:

- All four scores are between 0 and 25.
- Total score equals the sum of the four scores.
- Feedback agrees with the score explanations.
- Suggestions are technically correct.
- No correct statement is incorrectly identified as an error.
- No missing requirement is invented.
- Misconceptions are supported by evidence.
- The response follows the requested language.
- The JSON is valid.

LANGUAGE:
Write all feedback, score explanations, misconception
and suggestions in {language}.

Return ONLY valid JSON in this exact structure:

{{
    "concept_understanding": 0,
    "reasoning": 0,
    "application": 0,
    "accuracy": 0,
    "total_score": 0,
    "score_explanations": {{
        "concept_understanding": "Evidence supporting this score",
        "reasoning": "Evidence supporting this score",
        "application": "Evidence supporting this score",
        "accuracy": "Evidence supporting this score"
    }},
    "feedback": "Detailed feedback",
    "misconception": "Identified misconception or None identified",
    "suggestion": "Specific improvement suggestion"
}}
"""

    response = generate_response(prompt)

    try:
        cleaned_response = response.strip()

        cleaned_response = re.sub(
            r"^```(?:json)?\s*",
            "",
            cleaned_response,
            flags=re.IGNORECASE
        )

        cleaned_response = re.sub(
            r"\s*```$",
            "",
            cleaned_response
        )

        result = json.loads(cleaned_response)

        if not isinstance(result, dict):
            raise ValueError("AI response must be a JSON object.")

        required_fields = [
            "concept_understanding",
            "reasoning",
            "application",
            "accuracy",
            "total_score",
            "score_explanations",
            "feedback",
            "misconception",
            "suggestion"
        ]

        for field in required_fields:
            if field not in result:
                raise ValueError(f"Missing field: {field}")

        score_fields = [
            "concept_understanding",
            "reasoning",
            "application",
            "accuracy",
            "total_score"
        ]

        for field in score_fields:
            value = result[field]

            if (
                isinstance(value, bool)
                or not isinstance(value, (int, float))
                or not 0 <= value <= (
                    100 if field == "total_score" else 25
                )
            ):
                raise ValueError(f"Invalid score: {field}")

        expected_total = sum(
            result[field]
            for field in score_fields[:4]
        )

        if abs(result["total_score"] - expected_total) > 0.01:
            raise ValueError(
                "Total score does not match the dimension scores."
            )

        for field in ["feedback", "misconception", "suggestion"]:
            if (
                not isinstance(result[field], str)
                or not result[field].strip()
            ):
                raise ValueError(f"Invalid text field: {field}")

        if not isinstance(result["score_explanations"], dict):
            raise ValueError("Invalid score explanations.")

        for field in [
            "concept_understanding",
            "reasoning",
            "application",
            "accuracy"
        ]:
            explanation = result["score_explanations"].get(field)

            if (
                not isinstance(explanation, str)
                or not explanation.strip()
            ):
                raise ValueError(
                    f"Missing score explanation: {field}"
                )

        return result

    except (json.JSONDecodeError, ValueError, TypeError) as error:
        raise RuntimeError(
            f"Could not evaluate the answer: {error}"
        ) from error
