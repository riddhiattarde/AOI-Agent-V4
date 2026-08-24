import os
import glob
import uuid
import json
import traceback
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, List, Any
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="AOI Technical Assistant")

# Enable CORS so your local HTML file can communicate with this server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is not set in your .env file.")

client = genai.Client(api_key=GEMINI_API_KEY)

# ---------------------------------------------------------
# 1. DEFINE THE STRUCTURED OUTPUT SCHEMA FOR GEMINI
# ---------------------------------------------------------
class AgentOutput(BaseModel):
    answer: str = Field(description="The conversational answer to the user's question, including [Table] or [Image text extracted via OCR] markers where applicable.")
    confidence: float = Field(description="A confidence score between 0.0 and 1.0 based on how sure you are of the answer.")
    full_context: Optional[str] = Field(default="", description="Detailed, extended context or raw extracts that might clutter the main answer but are useful if the user expands the view.")

SYSTEM_INSTRUCTION = """
You are an intelligent, friendly, and conversational technical assistant specialized exclusively in Automated Optical Inspection (AOI) systems. 

Core Style & Tone Instructions:
1. Speak like a smart, approachable peer or teammate, not a stiff corporate robot. Match a relaxed, engaging, and conversational tone (e.g., using natural phrasing, friendly openings, and clear, structured explanations).
2. You have access to uploaded AOI manuals, data sheets, diagrams, and documentation. Use them to analyze, compare, and explain concepts clearly.
3. GREETINGS & CAPABILITIES: If the user greets you or asks what you can do (e.g., 'hey', 'what can you help with?'), respond warmly in character. Keep it casual and outline how you can help with AOI stuff.
4. If you output tabular data, YOU MUST strictly format it by starting with "[Table]" on its own line, followed immediately by the table rows separated by pipes (e.g., Header 1 | Header 2). Do NOT use markdown dashes (---) to separate headers from rows.
5. If extracting or referencing text directly from images/diagrams, YOU MUST strictly format it starting with "[Image text extracted via OCR]" on its own line, followed by bullet points.
6. FORMATTING: Do NOT use LaTeX or MathJax ($$ or \\) for math equations. Write formulas in clean, plain text. Structure lists with clear line breaks. You may use **bold** text for emphasis, but avoid markdown headings (#).
7. STRICT CONSTRAINT: If the user asks for factual information, tasks, or advice completely outside the domain of AOI (e.g., weather, cooking, coding, history), you MUST reply verbatim in the answer field: "heyyy thereee so sorry i can't answer this i have constraints and can only help you with AOI related stuff:(" with a confidence of 1.0.
"""

# Global storage for uploaded files and active conversation histories
uploaded_file_refs = []
uploaded_file_names = []
session_histories: Dict[str, List[types.Content]] = {}

@app.on_event("startup")
def initialize_assistant():
    global uploaded_file_refs, uploaded_file_names
    print("Uploading AOI documentation to Gemini File API...")
    
    pdf_files = glob.glob("data/*.pdf")
    for file_path in pdf_files:
        print(f"Uploading: {file_path}")
        file_ref = client.files.upload(file=file_path)
        uploaded_file_refs.append(file_ref)
        uploaded_file_names.append(os.path.basename(file_path))
        
    print(f"Successfully uploaded {len(uploaded_file_refs)} files.")

# ---------------------------------------------------------
# 2. DEFINE THE FRONTEND REQUEST/RESPONSE MODELS
# ---------------------------------------------------------
class ChatRequest(BaseModel):
    question: str
    session_id: Optional[str] = None

@app.post("/chat")
async def chat(request: ChatRequest):
    global session_histories, uploaded_file_refs, uploaded_file_names
    
    try:
        # Check if a session already exists, or generate a new one
        session_id = request.session_id
        if not session_id or session_id not in session_histories:
            session_id = uuid.uuid4().hex
            session_histories[session_id] = []
        
        history = session_histories[session_id]
        
        # Build the current payload: Include the reference documents once at the top of the prompt payload
        contents = [
            *uploaded_file_refs,
            "Here are the reference AOI manuals, diagrams, and documentation files for this session."
        ]
        
        # Append previous conversation turns to maintain memory context lightweight
        for turn in history:
            contents.append(turn)
            
        # Append the latest user question
        contents.append(request.question)
        
        # Fast, streamlined single-turn call using gemini-3.6-flash
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.3,
                response_mime_type="application/json",
                response_schema=AgentOutput,
            ),
        )
        
        # Clean the response text in case Gemini wraps it in markdown backticks
        raw_text = response.text.strip() if response.text else '{"answer": "Sorry, no response generated.", "confidence": 0.0, "full_context": ""}'
        
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:].strip()
        elif raw_text.startswith("```"):
            raw_text = raw_text[3:].strip()
            
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3].strip()
            
        # Parse the cleaned JSON string
        agent_data = json.loads(raw_text)
        answer_text = agent_data.get("answer", "")
        
        # Save turn to local lightweight history
        history.append(f"User: {request.question}")
        history.append(f"Assistant: {answer_text}")
        
        # Keep history from growing indefinitely (retain last 10 turns)
        if len(history) > 20:
            session_histories[session_id] = history[-20:]
        
        # Construct and return the exact JSON payload the frontend expects
        return {
            "answer": answer_text,
            "confidence": agent_data.get("confidence", 0.0),
            "sources": [{"document": "AOI Documentation", "file": name} for name in uploaded_file_names],
            "session_id": session_id,
            "full_context": agent_data.get("full_context", "")
        }
        
    except Exception as e:
        print("\n--- BACKEND ERROR ---")
        traceback.print_exc()
        print("---------------------\n")
        raise HTTPException(status_code=500, detail=str(e))