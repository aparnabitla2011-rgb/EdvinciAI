
import mysql.connector
from database.db import get_connection


def create_adaptive_learning_tables():
    """Create storage for guided correction and adaptive retests."""

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS correction_sessions (
                session_id INT AUTO_INCREMENT PRIMARY KEY,
                assessment_id INT NOT NULL,
                student_id INT NOT NULL,
                case_type VARCHAR(1) NOT NULL,
                initial_misconception TEXT,
                identified_weakness TEXT,
                retries_used TINYINT UNSIGNED DEFAULT 0,
                max_retries TINYINT UNSIGNED DEFAULT 3,
                learning_status VARCHAR(30) DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,

                UNIQUE KEY unique_assessment_case (
                    assessment_id, case_type
                ),

                FOREIGN KEY (assessment_id)
                    REFERENCES assessments(assessment_id),

                FOREIGN KEY (student_id)
                    REFERENCES students(student_id)
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS correction_attempts (
                attempt_id INT AUTO_INCREMENT PRIMARY KEY,
                session_id INT NOT NULL,
                retry_number TINYINT UNSIGNED NOT NULL,
                student_answer TEXT NOT NULL,
                hint_given TEXT,
                evaluation_json LONGTEXT,
                score DECIMAL(5,2),
                is_correct BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                UNIQUE KEY unique_retry (
                    session_id, retry_number
                ),

                FOREIGN KEY (session_id)
                    REFERENCES correction_sessions(session_id)
                    ON DELETE CASCADE
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS adaptive_retests (
                retest_id INT AUTO_INCREMENT PRIMARY KEY,
                session_id INT NOT NULL,
                stage VARCHAR(20) NOT NULL,
                question TEXT NOT NULL,
                student_answer TEXT,
                evaluation_json LONGTEXT,
                score DECIMAL(5,2),
                passed BOOLEAN DEFAULT FALSE,
                status VARCHAR(30) DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                UNIQUE KEY unique_retest_stage (
                    session_id, stage
                ),

                FOREIGN KEY (session_id)
                    REFERENCES correction_sessions(session_id)
                    ON DELETE CASCADE
            )
        """)

        connection.commit()
        print("Adaptive learning tables are ready!")
        return True

    except Exception as error:
        connection.rollback()
        print("Adaptive learning table creation failed:", error)
        return False

    finally:
        if cursor:
            cursor.close()
        connection.close()
