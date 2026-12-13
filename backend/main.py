
import json
import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal

from gemini_service import analyze_emergency
from database import (
    initialize_database,
    save_report,
    get_all_reports,
    update_report_status
)

app = FastAPI(
    title="LIFEBridge AI",
    description="AI-powered emergency assistance platform",
    version="2.0.0"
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


class StatusUpdate(BaseModel):
    status: Literal["Pending", "In Progress", "Resolved"]


@app.on_event("startup")
def startup():
    initialize_database()


@app.get("/")
def home():
    return {
        "message": "Welcome to LIFEBridge AI",
        "status": "running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


def extract_ai_data(result):
    if result.get("error"):
        print("GEMINI ERROR:", result["error"])
        return {}, ""

    analysis = result.get("analysis", "")

    try:
        cleaned = re.sub(
            r"```(?:json)?\s*|\s*```",
            "",
            analysis
        ).strip()

        ai_data = json.loads(cleaned)

        if not isinstance(ai_data, dict):
            ai_data = {}

    except (json.JSONDecodeError, TypeError) as error:
        print("JSON EXTRACTION ERROR:", error)
        print("RAW GEMINI ANALYSIS:", analysis)
        ai_data = {}

    return ai_data, analysis


@app.post("/analyze")
def analyze_report(request: EmergencyRequest):
    result = analyze_emergency(
        description=request.description,
        location=request.location,
        language=request.language
    )

    return result


@app.post("/reports")
def create_report(request: EmergencyRequest):

    result = analyze_emergency(
        description=request.description,
        location=request.location,
        language=request.language
    )

    print("\n========== GEMINI RESULT ==========")
    print(result)

    ai_data, analysis = extract_ai_data(result)

    print("\n========== EXTRACTED AI DATA ==========")
    print(ai_data)

    if result.get("error"):
        raise HTTPException(
            status_code=502,
            detail="Gemini analysis failed. Please try again."
        )

    if not ai_data:
        raise HTTPException(
            status_code=502,
            detail="Could not extract valid JSON from Gemini response."
        )

    report = {
        "emergency_type": ai_data.get(
            "emergency_type", "Emergency"
        ),
        "urgency": ai_data.get(
            "urgency", "Unknown"
        ),
        "summary": ai_data.get(
            "summary", analysis
        ),
        "immediate_safety_steps": ai_data.get(
            "immediate_safety_steps", []
        ),
        "recommended_actions": ai_data.get(
            "recommended_actions", []
        ),
        "warning": ai_data.get(
            "warning", "AI-generated and unverified."
        ),
        "location": request.location,
        "description": request.description,
        "language": request.language
    }

    report_id = save_report(report)

    return {
        "message": "Emergency report saved successfully",
        "report_id": report_id,
        "report": report,
        "verification_status": "AI-generated and unverified"
    }


@app.get("/reports")
def list_reports():
    return {
        "reports": get_all_reports()
    }


@app.put("/reports/{report_id}/status")
def change_report_status(
    report_id: int,
    request: StatusUpdate
):
    updated = update_report_status(
        report_id,
        request.status
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Report not found"
        )

    return {
        "message": "Report status updated",
        "report_id": report_id,
        "status": request.status
    }
