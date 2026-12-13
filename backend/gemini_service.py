
import os
from pathlib import Path
from google import genai
from google.genai import types
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)


def analyze_emergency(description, location, language="English"):
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        return {"error": "Gemini API key is not configured."}

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
You are LIFEBridge AI, an emergency information assistant.

Analyze this emergency carefully.

Location: {location}
Description: {description}
Language: {language}

Return a valid JSON object only, with exactly these fields:

{{
  "emergency_type": "Flood, Fire, Medical, Accident, or Other",
  "urgency": "Low, Medium, High, or Critical",
  "summary": "Short emergency summary",
  "immediate_safety_steps": [
    "Practical immediate safety step 1",
    "Practical immediate safety step 2"
  ],
  "recommended_actions": [
    "Recommended action 1",
    "Recommended action 2"
  ],
  "warning": "AI-generated and unverified. Follow official emergency services."
}}

Important:
- Write all values in {language}.
- immediate_safety_steps and recommended_actions must be lists of strings.
- Give cautious, practical advice.
- Never invent emergency contacts or claim help has been contacted.
- Never recommend entering floodwater or rapidly moving water.
- For floods, advise moving to a safer higher level only if it is safe to do so.
- Never advise going onto a roof unless emergency responders direct it.
- Warn users to stay away from electrical equipment and fallen power lines.
- Encourage contacting official emergency services immediately for critical emergencies.
- Do not claim that resources are verified.
- Return JSON only. No Markdown or code fences.
"""

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2
            )
        )

        return {
            "analysis": response.text,
            "verification_status": "AI-generated and unverified"
        }

    except Exception as error:
        return {"error": str(error)}
