from utils.scoring import evaluate_answer
from fastapi import APIRouter, HTTPException,Depends
from pydantic import BaseModel, Field
from database.db import (
    create_assessment,
    get_student_assessment_by_id,
    save_student_assessment_answer,
    save_student_assessment_result,
    complete_student_assessment,
    get_student_assessments,
)
import json
from backend.routes.auth import get_current_student
from ai.question_generator import generate_paired_questions


router = APIRouter(
    prefix="/assessment",
    tags=["Assessment"]
)

class AssessmentStartRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    language: str = "English"
    study_material: str | None = Field(
        default=None,
        max_length=20000
    )

class QuestionRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    language: str = "English"

class EvaluationRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    core_concept: str
    question: str
    answer: str = Field(min_length=1)
    language: str = "English"


class AssessmentSubmitRequest(BaseModel):
    assessment_id: int = Field(gt=0)
    case_a_answer: str = Field(min_length=1)
    case_b_answer: str = Field(min_length=1)
    language: str = "English"


@router.post("/generate")
def generate_questions(request: QuestionRequest):
    try:
        result = generate_paired_questions(
            request.topic,
            request.language
        )

        if not result:
            raise HTTPException(
                status_code=500,
                detail="Question generation returned no result."
            )

        return result

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

@router.post("/evaluate")
def evaluate_student(request: EvaluationRequest):
    try:
        result = evaluate_answer(
            topic=request.topic,
            core_concept=request.core_concept,
            question=request.question,
            answer=request.answer,
            language=request.language
        )

        if not result:
            raise HTTPException(
                status_code=500,
                detail="Evaluation returned no result."
            )

        return result

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

@router.post("/start")
def start_assessment(
    request: AssessmentStartRequest,
    student_id: int = Depends(get_current_student)
):
    try:
        questions = generate_paired_questions(
    topic=request.topic,
    language=request.language,
    study_material=request.study_material
)
        print("DEBUG questions:", repr(questions))
        print("DEBUG student_id:", repr(student_id))

        assessment_id = create_assessment(
            student_id=student_id,
            concept_name=questions["core_concept"],
            case_a_question=questions["case_a_question"],
            case_b_question=questions["case_b_question"]
        )
        print("DEBUG assessment_id:", repr(assessment_id))

        if not assessment_id:
            raise HTTPException(
                status_code=500,
                detail="Could not save assessment."
            )

        return {
            "message": "Assessment created successfully",
            "assessment_id": assessment_id,
            "student_id": student_id,
            "topic": questions["topic"],
            "core_concept": questions["core_concept"],
            "case_a_question": questions["case_a_question"],
            "case_b_question": questions["case_b_question"]
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Assessment generation failed: {str(error)}"
        )


@router.post("/submit")
def submit_assessment(
    request: AssessmentSubmitRequest,
    student_id: int = Depends(get_current_student)
):
    try:
        # 1. Fetch assessment and verify ownership
        assessment = get_student_assessment_by_id(
            request.assessment_id,
            student_id
        )

        if not assessment:
            raise HTTPException(
                status_code=404,
                detail="Assessment not found."
            )

        if assessment["status"] != "In Progress":
            raise HTTPException(
                status_code=400,
                detail="This assessment is already completed."
            )

        # 2. Evaluate both answers using stored questions
        evaluation_a = evaluate_answer(
            topic=assessment["concept_name"],
            core_concept=assessment["concept_name"],
            question=assessment["case_a_question"],
            answer=request.case_a_answer,
            language=request.language
        )

        evaluation_b = evaluate_answer(
            topic=assessment["concept_name"],
            core_concept=assessment["concept_name"],
            question=assessment["case_b_question"],
            answer=request.case_b_answer,
            language=request.language
        )

        if not evaluation_a or not evaluation_b:
            raise HTTPException(
                status_code=500,
                detail="Could not evaluate both answers."
            )

        # 3. Save answers
        saved_a = save_student_assessment_answer(
            request.assessment_id,
            student_id,
            "A",
            request.case_a_answer
        )

        saved_b = save_student_assessment_answer(
            request.assessment_id,
            student_id,
            "B",
            request.case_b_answer
        )

        if not saved_a or not saved_b:
            raise HTTPException(
                status_code=500,
                detail="Could not save student answers."
            )

        # 4. Save evaluation results
        saved_result_a = save_student_assessment_result(
            request.assessment_id,
            student_id,
            "A",
            evaluation_a["total_score"],
            json.dumps(evaluation_a)
        )

        saved_result_b = save_student_assessment_result(
            request.assessment_id,
            student_id,
            "B",
            evaluation_b["total_score"],
            json.dumps(evaluation_b)
        )

        if not saved_result_a or not saved_result_b:
            raise HTTPException(
                status_code=500,
                detail="Could not save evaluation results."
            )

        # 5. Complete assessment
        completed = complete_student_assessment(
            request.assessment_id,
            student_id
        )

        if not completed:
            raise HTTPException(
                status_code=500,
                detail="Could not complete assessment."
            )

        # 6. Calculate transfer gap
        transfer_gap = (
            float(evaluation_a["total_score"])
            - float(evaluation_b["total_score"])
        )

        return {
            "message": "Assessment submitted successfully",
            "assessment_id": request.assessment_id,
            "case_a_evaluation": evaluation_a,
            "case_b_evaluation": evaluation_b,
            "transfer_gap": transfer_gap,
            "status": "Completed"
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Assessment submission error:", error)
        raise HTTPException(
            status_code=500,
            detail="Assessment submission failed."
        )


@router.get("/history")
def assessment_history(
    student_id: int = Depends(get_current_student)
):
    """Return all assessments belonging to the logged-in student."""

    assessments = get_student_assessments(student_id)

    return {
        "total_assessments": len(assessments),
        "assessments": assessments
    }


@router.get("/history/{assessment_id}")
def assessment_detail(
    assessment_id: int,
    student_id: int = Depends(get_current_student)
):
    """Return one assessment with answers and AI feedback."""

    assessment = get_student_assessment_by_id(
        assessment_id,
        student_id
    )

    if not assessment:
        raise HTTPException(
            status_code=404,
            detail="Assessment not found."
        )

    return {"assessment": assessment}


@router.get("/progress")
def assessment_progress(
    student_id: int = Depends(get_current_student)
):
    """Calculate the student's overall assessment progress."""

    assessments = get_student_assessments(student_id)

    completed = [
        item for item in assessments
        if item.get("status") == "Completed"
    ]

    def average(field):
        values = [
            float(item[field])
            for item in completed
            if item.get(field) is not None
        ]

        return round(sum(values) / len(values), 2) if values else 0

    return {
        "total_assessments": len(assessments),
        "completed_assessments": len(completed),
        "in_progress_assessments": len(assessments) - len(completed),
        "average_case_a_score": average("case_a_score"),
        "average_case_b_score": average("case_b_score"),
        "average_transfer_gap": average("transfer_gap"),
        "average_overall_score": round(
            (average("case_a_score") + average("case_b_score")) / 2,
            2
        )
    }
