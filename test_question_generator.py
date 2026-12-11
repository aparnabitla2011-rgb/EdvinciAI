
from ai.question_generator import generate_paired_questions


try:

    questions = generate_paired_questions(
        topic="Database Normalization",
        language="Hindi"
    )

    print("\nQUESTION GENERATION SUCCESSFUL")

    print("\nTopic:")
    print(questions["topic"])

    print("\nCore Concept:")
    print(questions["core_concept"])

    print("\nCASE A — FAMILIAR CONTEXT")
    print(questions["case_a_question"])

    print("\nCASE B — UNFAMILIAR CONTEXT")
    print(questions["case_b_question"])

except Exception as error:

    print("\nQUESTION GENERATION FAILED")
    print(error)
