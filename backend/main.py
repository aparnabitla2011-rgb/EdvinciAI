from backend.routes.auth import router as auth_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.learn import router as learn_router
app = FastAPI(
    title="Edvinci AI API",
    description="AI-powered scenario-based adaptive learning platform",
    version="1.0.0"
)

# Allow the Next.js frontend to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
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