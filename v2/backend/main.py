from backend.routes.auth import router as auth_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.learn import router as learn_router
from backend.routes.adaptive import router as adaptive_router
app = FastAPI(
    title="Edvinci AI API",
    description="AI-powered scenario-based adaptive learning platform",
    version="1.0.0"
)
# Allow local and deployed Next.js frontend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "https://self-learning-49j5.onrender.com/",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
def home():
    return {
        "message": "Welcome to Edvinci AI API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Edvinci AI"
    }
from backend.routes.assessment import router as assessment_router

app.include_router(assessment_router)
app.include_router(auth_router)
app.include_router(learn_router)
app.include_router(adaptive_router)