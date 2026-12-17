import os

from datetime import datetime, timedelta, timezone
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi import APIRouter, HTTPException,Depends
from pydantic import BaseModel, EmailStr
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from dotenv import load_dotenv

from database.db import add_student, get_student_by_email
from utils.auth import hash_password, verify_password
from database.db import (
    add_student,
    get_student_by_email,
    get_student_by_id
)

load_dotenv()

router = APIRouter(prefix="/auth", tags=["Authentication"])

SECRET_KEY = os.getenv("AUTH_SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("AUTH_SECRET_KEY is missing from .env")

serializer = URLSafeTimedSerializer(
    SECRET_KEY,
    salt="edvinci-auth"
)

security = HTTPBearer()

TOKEN_MAX_AGE = 3600

class RegisterRequest(BaseModel):
    student_name: str
    email: EmailStr
    password: str
    preferred_language: str = "English"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def create_access_token(student_id: int):
    payload = {
        "student_id": student_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    return serializer.dumps(payload)

def get_current_student(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        payload = serializer.loads(
            token,
            max_age=TOKEN_MAX_AGE
        )

        student_id = payload.get("student_id")

        if not student_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

        return student_id

    except (BadSignature, SignatureExpired):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )

@router.post("/register")
def register_student(data: RegisterRequest):

    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters"
        )

    if not data.student_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Student name cannot be empty"
        )

    password_hash = hash_password(data.password)

    student_id = add_student(
        data.student_name.strip(),
        data.email,
        data.preferred_language,
        password_hash
    )

    if student_id is None:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    return {
        "message": "Registration successful",
        "student_id": student_id
    }


@router.post("/login")
def login_student(data: LoginRequest):

    student = get_student_by_email(data.email)

    if not student or not student.get("password_hash"):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not verify_password(
        data.password,
        student["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(student["student_id"])

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "student": {
            "student_id": student["student_id"],
            "student_name": student["student_name"],
            "email": student["email"],
            "preferred_language": student["preferred_language"]
        }
    }

@router.get("/me")
def get_my_profile(
    student_id: int = Depends(get_current_student)
):
    student = get_student_by_id(student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return {
        "student_id": student["student_id"],
        "student_name": student["student_name"],
        "email": student["email"],
        "preferred_language": student["preferred_language"]
    }