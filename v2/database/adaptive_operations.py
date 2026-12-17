
import json

from database.db import get_connection


MAX_RETRIES = 3

ALLOWED_STATUSES = {
    "active",
    "weakness_retest",
    "transfer_retest",
    "independent_understanding",
    "guided_understanding",
    "transfer_demonstrated",
    "needs_more_practice",
    "skipped",
}


def create_correction_session(
    assessment_id,
    student_id,
    case_type,
    diagnosis
):
    if case_type not in ("A", "B"):
        raise ValueError("case_type must be A or B.")

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO correction_sessions (
                assessment_id,
                student_id,
                case_type,
                initial_misconception,
                identified_weakness,
                retries_used,
                max_retries,
                learning_status
            )
            VALUES (%s, %s, %s, %s, %s, 0, %s, 'active')
            ON DUPLICATE KEY UPDATE
                session_id = LAST_INSERT_ID(session_id)
            """,
            (
                assessment_id,
                student_id,
                case_type,
                diagnosis.get("weakness", ""),
                diagnosis.get("weakness", ""),
                MAX_RETRIES,
            )
        )

        session_id = cursor.lastrowid
        connection.commit()

        return session_id

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()


def get_correction_session(session_id, student_id):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT cs.*
            FROM correction_sessions cs
            INNER JOIN assessments a
                ON cs.assessment_id = a.assessment_id
            WHERE cs.session_id = %s
              AND cs.student_id = %s
              AND a.student_id = %s
            """,
            (session_id, student_id, student_id)
        )

        return cursor.fetchone()

    finally:
        cursor.close()
        connection.close()


def get_correction_attempts(session_id):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT *
            FROM correction_attempts
            WHERE session_id = %s
            ORDER BY retry_number ASC
            """,
            (session_id,)
        )

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()


def save_correction_attempt(
    session_id,
    student_id,
    retry_number,
    student_answer,
    hint_given,
    evaluation,
    is_correct
):
    if not isinstance(is_correct, bool):
        raise ValueError("is_correct must be explicitly provided as True or False.")

    if not 1 <= retry_number <= MAX_RETRIES:
        raise ValueError("Retry number must be between 1 and 3.")

    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        # Lock the session so simultaneous requests cannot exceed the limit.
        cursor.execute(
            """
            SELECT cs.*
            FROM correction_sessions cs
            INNER JOIN assessments a
                ON cs.assessment_id = a.assessment_id
            WHERE cs.session_id = %s
              AND cs.student_id = %s
              AND a.student_id = %s
            FOR UPDATE
            """,
            (session_id, student_id, student_id)
        )

        session = cursor.fetchone()

        if not session:
            raise ValueError("Correction session not found.")

        if session["learning_status"] != "active":
            raise ValueError("This correction session is not active.")

        expected_retry = int(session["retries_used"]) + 1

        if retry_number != expected_retry:
            raise ValueError(
                f"Expected retry number {expected_retry}."
            )

        if retry_number > int(session["max_retries"]):
            raise ValueError("Maximum retry limit reached.")

        cursor.execute(
            """
            INSERT INTO correction_attempts (
                session_id,
                retry_number,
                student_answer,
                hint_given,
                evaluation_json,
                score,
                is_correct
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                session_id,
                retry_number,
                student_answer,
                hint_given,
                json.dumps(evaluation),
                evaluation.get("total_score", 0),
                is_correct
            )
        )

        cursor.execute(
            """
            UPDATE correction_sessions
            SET retries_used = %s
            WHERE session_id = %s
            """,
            (retry_number, session_id)
        )

        connection.commit()

        return {
            "attempt_id": cursor.lastrowid,
            "retry_number": retry_number,
            "is_correct": is_correct,
            "retries_used": retry_number,
            "retries_remaining": int(session["max_retries"]) - retry_number
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()


def update_correction_status(session_id, status):
    if status not in ALLOWED_STATUSES:
        raise ValueError("Invalid correction status.")

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            UPDATE correction_sessions
            SET learning_status = %s
            WHERE session_id = %s
            """,
            (status, session_id)
        )

        updated = cursor.rowcount > 0
        connection.commit()

        return updated

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()



def save_adaptive_retest(
    session_id,
    student_id,
    stage,
    question,
    student_answer,
    evaluation,
    passed,
    next_status
):
    if stage not in ("weakness", "transfer"):
        raise ValueError("Stage must be weakness or transfer.")

    if not isinstance(passed, bool):
        raise ValueError("passed must be explicitly True or False.")

    expected_next_status = (
        "transfer_retest" if stage == "weakness" and passed
        else "transfer_demonstrated" if stage == "transfer" and passed
        else "needs_more_practice"
    )

    if next_status != expected_next_status:
        raise ValueError("Invalid status transition for this retest.")

    if next_status not in ALLOWED_STATUSES:
        raise ValueError("Invalid correction status.")

    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT cs.*
            FROM correction_sessions cs
            INNER JOIN assessments a
                ON cs.assessment_id = a.assessment_id
            WHERE cs.session_id = %s
              AND cs.student_id = %s
              AND a.student_id = %s
            FOR UPDATE
            """,
            (session_id, student_id, student_id)
        )

        session = cursor.fetchone()

        if not session:
            raise ValueError("Correction session not found.")

        expected_status = (
            "guided_understanding"
            if stage == "weakness"
            else "transfer_retest"
        )

        if session["learning_status"] != expected_status:
            raise ValueError("Retest is not allowed at this stage.")

        cursor.execute(
            """
            SELECT retest_id, question
            FROM adaptive_retests
            WHERE session_id = %s
              AND stage = %s
              AND status = 'pending'
            FOR UPDATE
            """,
            (session_id, stage)
        )

        pending = cursor.fetchone()

        if not pending:
            raise ValueError("No pending retest question exists.")

        if pending["question"] != question:
            raise ValueError("Submitted question does not match stored question.")

        cursor.execute(
            """
            UPDATE adaptive_retests
            SET student_answer = %s,
                evaluation_json = %s,
                score = %s,
                passed = %s,
                status = 'completed'
            WHERE retest_id = %s
              AND status = 'pending'
            """,
            (
                student_answer,
                json.dumps(evaluation, ensure_ascii=False),
                evaluation.get("total_score", 0),
                passed,
                pending["retest_id"]
            )
        )

        if cursor.rowcount != 1:
            raise ValueError("Retest could not be completed.")

        cursor.execute(
            """
            UPDATE correction_sessions
            SET learning_status = %s
            WHERE session_id = %s
            """,
            (next_status, session_id)
        )

        if cursor.rowcount != 1:
            raise ValueError("Correction status could not be updated.")

        connection.commit()

        return {
            "retest_id": pending["retest_id"],
            "stage": stage,
            "passed": passed,
            "learning_status": next_status
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()


def get_or_create_pending_retest(
    session_id,
    student_id,
    stage,
    question
):
    if stage not in ("weakness", "transfer"):
        raise ValueError("Invalid retest stage.")

    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT cs.*
            FROM correction_sessions cs
            INNER JOIN assessments a
                ON cs.assessment_id = a.assessment_id
            WHERE cs.session_id = %s
              AND cs.student_id = %s
              AND a.student_id = %s
            FOR UPDATE
            """,
            (session_id, student_id, student_id)
        )

        session = cursor.fetchone()

        if not session:
            raise ValueError("Correction session not found.")

        expected_status = (
            "guided_understanding"
            if stage == "weakness"
            else "transfer_retest"
        )

        if session["learning_status"] != expected_status:
            raise ValueError("Retest is not allowed at this stage.")

        cursor.execute(
            """
            SELECT *
            FROM adaptive_retests
            WHERE session_id = %s AND stage = %s
            """,
            (session_id, stage)
        )

        existing = cursor.fetchone()

        if existing:
            if existing["status"] == "pending":
                connection.commit()
                return existing["question"]

            raise ValueError("This retest has already been completed.")

        cursor.execute(
            """
            INSERT INTO adaptive_retests (
                session_id,
                stage,
                question,
                status
            )
            VALUES (%s, %s, %s, 'pending')
            """,
            (session_id, stage, question)
        )

        connection.commit()
        return question

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()

def get_pending_retest_question(session_id, student_id, stage):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT ar.question
            FROM adaptive_retests ar
            INNER JOIN correction_sessions cs
                ON ar.session_id = cs.session_id
            INNER JOIN assessments a
                ON cs.assessment_id = a.assessment_id
            WHERE ar.session_id = %s
              AND cs.student_id = %s
              AND a.student_id = %s
              AND ar.stage = %s
              AND ar.status = 'pending'
            """,
            (session_id, student_id, student_id, stage)
        )

        result = cursor.fetchone()

        return result["question"] if result else None

    finally:
        cursor.close()
        connection.close()


def create_recovery_practice(
    session_id,
    student_id,
    explanation,
    question
):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT *
            FROM correction_sessions
            WHERE session_id = %s
              AND student_id = %s
            FOR UPDATE
            """,
            (session_id, student_id)
        )

        session = cursor.fetchone()

        if not session:
            raise ValueError("Correction session not found.")

        if session["learning_status"] != "needs_more_practice":
            raise ValueError(
                "Recovery practice is not available for this session."
            )

        # Reuse an existing pending practice instead of duplicating it.
        cursor.execute(
            """
            SELECT *
            FROM correction_recovery_practices
            WHERE session_id = %s
              AND status = 'pending'
            ORDER BY practice_number DESC
            LIMIT 1
            """,
            (session_id,)
        )

        existing = cursor.fetchone()

        if existing:
            connection.commit()
            return existing

        cursor.execute(
            """
            SELECT COALESCE(MAX(practice_number), 0) + 1 AS next_number
            FROM correction_recovery_practices
            WHERE session_id = %s
            """,
            (session_id,)
        )

        practice_number = cursor.fetchone()["next_number"]

        cursor.execute(
            """
            INSERT INTO correction_recovery_practices (
                session_id,
                practice_number,
                explanation,
                question,
                status
            )
            VALUES (%s, %s, %s, %s, 'pending')
            """,
            (
                session_id,
                practice_number,
                explanation,
                question
            )
        )

        practice_id = cursor.lastrowid
        connection.commit()

        return {
            "practice_id": practice_id,
            "session_id": session_id,
            "practice_number": practice_number,
            "explanation": explanation,
            "question": question,
            "status": "pending"
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()


def get_pending_recovery_practice(session_id, student_id):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT crp.*
            FROM correction_recovery_practices crp
            INNER JOIN correction_sessions cs
                ON crp.session_id = cs.session_id
            WHERE crp.session_id = %s
              AND cs.student_id = %s
              AND crp.status = 'pending'
            ORDER BY crp.practice_number DESC
            LIMIT 1
            """,
            (session_id, student_id)
        )

        return cursor.fetchone()

    finally:
        cursor.close()
        connection.close()


def save_recovery_practice_answer(
    session_id,
    student_id,
    practice_id,
    student_answer,
    evaluation,
    passed
):
    if not isinstance(passed, bool):
        raise ValueError("passed must be True or False.")

    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT *
            FROM correction_sessions
            WHERE session_id = %s
              AND student_id = %s
            FOR UPDATE
            """,
            (session_id, student_id)
        )

        session = cursor.fetchone()

        if not session:
            raise ValueError("Correction session not found.")

        if session["learning_status"] != "needs_more_practice":
            raise ValueError("Recovery practice is not active.")

        cursor.execute(
            """
            SELECT *
            FROM correction_recovery_practices
            WHERE practice_id = %s
              AND session_id = %s
              AND status = 'pending'
            FOR UPDATE
            """,
            (practice_id, session_id)
        )

        practice = cursor.fetchone()

        if not practice:
            raise ValueError("Pending recovery practice not found.")

        cursor.execute(
            """
            UPDATE correction_recovery_practices
            SET student_answer = %s,
                evaluation_json = %s,
                score = %s,
                passed = %s,
                status = 'completed'
            WHERE practice_id = %s
              AND status = 'pending'
            """,
            (
                student_answer,
                json.dumps(evaluation, ensure_ascii=False),
                evaluation.get("total_score", 0),
                passed,
                practice_id
            )
        )

        if cursor.rowcount != 1:
            raise ValueError("Could not save recovery practice.")

        next_status = (
            "guided_understanding" if passed
            else "needs_more_practice"
        )

        cursor.execute(
            """
            UPDATE correction_sessions
            SET learning_status = %s
            WHERE session_id = %s
            """,
            (next_status, session_id)
        )

        connection.commit()

        return {
            "practice_id": practice_id,
            "passed": passed,
            "learning_status": next_status
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()


def get_recovery_practices(session_id, student_id):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT crp.*
            FROM correction_recovery_practices crp
            INNER JOIN correction_sessions cs
                ON crp.session_id = cs.session_id
            WHERE crp.session_id = %s
              AND cs.student_id = %s
            ORDER BY crp.practice_number ASC
            """,
            (session_id, student_id)
        )

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()
