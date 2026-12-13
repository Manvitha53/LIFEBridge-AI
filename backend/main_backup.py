from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from gemini_service import analyze_emergency

app = FastAPI(
    title="LIFEBridge AI",
    description="AI-powered emergency assistance platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class EmergencyRequest(BaseModel):
    description: str
    location: str
    language: str = "English"

@app.get("/")
def home():
    return {
        "message": "Welcome to LIFEBridge AI",
        "status": "running"
    }

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/analyze")
def analyze_report(request: EmergencyRequest):
    return analyze_emergency(
        description=request.description,
        location=request.location,
        language=request.language
    )