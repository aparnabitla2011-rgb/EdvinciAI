
import os
import mysql.connector
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()



def get_connection():
    """Connect to the V2 TiDB Cloud database."""

    connection = mysql.connector.connect(
        host=os.getenv("MYSQL_HOST"),
        port=int(os.getenv("MYSQL_PORT", "4000")),
        user=os.getenv("MYSQL_USER"),
        password=os.getenv("MYSQL_PASSWORD"),
        database=os.getenv("MYSQL_DATABASE", "edvinci_ai_v2"),
        ssl_ca=os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "isrgrootx1.pem"
),
        ssl_verify_cert=True,
        ssl_verify_identity=True,
        use_pure=True
    )

    return connection



def create_students_table():
    """
    Create the students table if it does not already exist.
    """

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS students (
                student_id INT AUTO_INCREMENT PRIMARY KEY,
                student_name VARCHAR(100) NOT NULL,
                email VARCHAR(150) UNIQUE NOT NULL,
                preferred_language VARCHAR(10) DEFAULT 'English',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                password_hash VARCHAR(255)
            )
        """)

        connection.commit()
        print("Students table is ready!")

    finally:
        if cursor:
            cursor.close()

        connection.close()

############22222222222##########
def add_student(
    student_name,
    email,
    preferred_language,
    password_hash
):
    """Register a student with a securely hashed password."""

    connection = get_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO students
        (student_name, email, preferred_language, password_hash)
        VALUES (%s, %s, %s, %s)
        """

        cursor.execute(
            query,
            (student_name, email, preferred_language, password_hash)
        )

        connection.commit()
        return cursor.lastrowid

    except mysql.connector.IntegrityError:
        connection.rollback()
        return None

    finally:
        cursor.close()
        connection.close()



def get_student_by_email(email):
    """Retrieve a student using their email address."""

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        query = "SELECT * FROM students WHERE email = %s"
        cursor.execute(query, (email,))

        student = cursor.fetchone()

        return student

    finally:
        if cursor:
            cursor.close()

        connection.close()

def get_student_by_id(student_id):
    """Retrieve a student using their student ID."""

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        query = "SELECT * FROM students WHERE student_id = %s"
        cursor.execute(query, (student_id,))

        student = cursor.fetchone()

        return student

    finally:
        if cursor:
            cursor.close()

        connection.close()


def create_assessment_tables():
    """
    Create the assessments table if it does not already exist.
    """

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS assessments (
                assessment_id INT AUTO_INCREMENT PRIMARY KEY,
                student_id INT NOT NULL,
                concept_name VARCHAR(150),
                case_a_answer TEXT,
                case_b_answer TEXT,
                case_a_score DECIMAL(5,2),
                case_b_score DECIMAL(5,2),
                transfer_gap DECIMAL(5,2),
                assessment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                case_a_question TEXT,
                case_b_question TEXT,
                case_a_feedback TEXT,
                case_b_feedback TEXT,
                status VARCHAR(30) DEFAULT 'In Progress',

                FOREIGN KEY (student_id)
                REFERENCES students(student_id)
            )
        """)

        connection.commit()
        print("Assessment table is ready!")
        return True

    except Exception as e:
        print("Assessment table creation error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()




def create_assessment(
    student_id,
    concept_name,
    case_a_question,
    case_b_question
):
    """Create a new paired concept transfer assessment."""

    connection = get_connection()

    if connection is None:
        return None

    cursor = None

    try:
        cursor = connection.cursor()

        query = """
            INSERT INTO assessments (
                student_id,
                concept_name,
                case_a_question,
                case_b_question,
                status
            )
            VALUES (%s, %s, %s, %s, %s)
        """

        values = (
            student_id,
            concept_name,
            case_a_question,
            case_b_question,
            "In Progress"
        )

        cursor.execute(query, values)

        connection.commit()

        return cursor.lastrowid

    except Exception as e:
        print("Assessment creation error:", e)
        connection.rollback()
        return None

    finally:
        if cursor:
            cursor.close()

        connection.close()




def save_assessment_result(
    assessment_id,
    case_type,
    score,
    feedback
):
    """
    Save AI evaluation results for Case A or Case B.
    """

    if case_type not in ["A", "B"]:
        return False

    if score is None or not 0 <= score <= 100:
        return False

    if not feedback or not feedback.strip():
        return False

    connection = get_connection()

    if connection is None:
        return False

    cursor = None

    try:
        cursor = connection.cursor()

        if case_type == "A":
            score_column = "case_a_score"
            feedback_column = "case_a_feedback"
        else:
            score_column = "case_b_score"
            feedback_column = "case_b_feedback"

        query = f"""
            UPDATE assessments
            SET {score_column} = %s,
                {feedback_column} = %s
            WHERE assessment_id = %s
        """

        cursor.execute(
            query,
            (score, feedback.strip(), assessment_id)
        )

        connection.commit()

        return cursor.rowcount > 0

    except Exception as e:
        print("Assessment result saving error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()



def complete_assessment(assessment_id):
    """
    Calculate transfer gap and mark assessment completed
    only after both cases have been evaluated.
    """

    connection = get_connection()

    if connection is None:
        return False

    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                case_a_answer,
                case_b_answer,
                case_a_score,
                case_b_score,
                case_a_feedback,
                case_b_feedback
            FROM assessments
            WHERE assessment_id = %s
        """, (assessment_id,))

        result = cursor.fetchone()

        if not result:
            return False

        required_fields = [
            "case_a_answer",
            "case_b_answer",
            "case_a_score",
            "case_b_score",
            "case_a_feedback",
            "case_b_feedback"
        ]

        if any(result[field] is None for field in required_fields):
            return False

        if not result["case_a_answer"].strip():
            return False

        if not result["case_b_answer"].strip():
            return False

        case_a = float(result["case_a_score"])
        case_b = float(result["case_b_score"])

        transfer_gap = case_a - case_b

        cursor.execute("""
            UPDATE assessments
            SET transfer_gap = %s,
                status = 'Completed'
            WHERE assessment_id = %s
        """, (transfer_gap, assessment_id))

        connection.commit()

        return True

    except Exception as e:
        print("Assessment completion error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()




def get_student_assessments(student_id):
    """Retrieve all assessments belonging to a student."""

    connection = get_connection()

    if connection is None:
        return []

    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT *
            FROM assessments
            WHERE student_id = %s
            ORDER BY assessment_date DESC
        """

        cursor.execute(query, (student_id,))
        assessments = cursor.fetchall()

        return assessments

    except Exception as e:
        print("Student assessment retrieval error:", e)
        return []

    finally:
        if cursor:
            cursor.close()

        connection.close()



def get_student_assessment_by_id(assessment_id, student_id):
    """Fetch an assessment only if it belongs to the given student."""

    connection = get_connection()

    if connection is None:
        return None

    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT *
            FROM assessments
            WHERE assessment_id = %s
            AND student_id = %s
        """

        cursor.execute(query, (assessment_id, student_id))

        return cursor.fetchone()

    except Exception as e:
        print("Student assessment retrieval error:", e)
        return None

    finally:
        if cursor:
            cursor.close()

        connection.close()

def save_student_assessment_answer(
    assessment_id,
    student_id,
    case_type,
    answer
):
    """Save an answer only for an assessment owned by the student."""

    if case_type not in ("A", "B"):
        return False

    connection = get_connection()

    if connection is None:
        return False

    cursor = None

    try:
        cursor = connection.cursor()

        if case_type == "A":
            column = "case_a_answer"
        else:
            column = "case_b_answer"

        query = f"""
            UPDATE assessments
            SET {column} = %s
            WHERE assessment_id = %s
            AND student_id = %s
            AND status = 'In Progress'
        """

        cursor.execute(
            query,
            (answer, assessment_id, student_id)
        )

        updated = cursor.rowcount > 0
        connection.commit()

        return updated

    except Exception as e:
        print("Student answer saving error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()

def save_student_assessment_result(
    assessment_id,
    student_id,
    case_type,
    score,
    feedback
):
    """Save evaluation results only for the assessment owner."""

    if case_type not in ("A", "B"):
        return False

    connection = get_connection()

    if connection is None:
        return False

    cursor = None

    try:
        cursor = connection.cursor()

        if case_type == "A":
            score_column = "case_a_score"
            feedback_column = "case_a_feedback"
        else:
            score_column = "case_b_score"
            feedback_column = "case_b_feedback"

        query = f"""
            UPDATE assessments
            SET {score_column} = %s,
                {feedback_column} = %s
            WHERE assessment_id = %s
            AND student_id = %s
            AND status = 'In Progress'
        """

        cursor.execute(
            query,
            (score, feedback, assessment_id, student_id)
        )

        updated = cursor.rowcount > 0
        connection.commit()

        return updated

    except Exception as e:
        print("Student evaluation saving error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()

def complete_student_assessment(assessment_id, student_id):
    """Complete an assessment only when both cases are fully evaluated."""

    connection = get_connection()

    if connection is None:
        return False

    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT case_a_answer, case_b_answer,
                    case_a_score, case_b_score,
                    case_a_feedback, case_b_feedback
            FROM assessments
            WHERE assessment_id = %s
            AND student_id = %s
            AND status = 'In Progress'
            """,
            (assessment_id, student_id)
        )

        assessment = cursor.fetchone()

        if not assessment:
            return False

        required_fields = [
            "case_a_answer", "case_b_answer",
            "case_a_score", "case_b_score",
            "case_a_feedback", "case_b_feedback"
        ]

        if any(assessment[field] is None for field in required_fields):
            return False

        transfer_gap = (
            float(assessment["case_a_score"])
            - float(assessment["case_b_score"])
        )

        cursor.execute(
            """
            UPDATE assessments
            SET transfer_gap = %s,
                status = 'Completed'
            WHERE assessment_id = %s
            AND student_id = %s
            AND status = 'In Progress'
            """,
            (transfer_gap, assessment_id, student_id)
        )

        connection.commit()

        return cursor.rowcount > 0

    except Exception as e:
        print("Assessment completion error:", e)
        connection.rollback()
        return False

    finally:
        if cursor:
            cursor.close()

        connection.close()

