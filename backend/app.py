import os
import json
import io
from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
from dotenv import load_dotenv
from pypdf import PdfReader
from docx import Document

# Load .env file if exists
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for Next.js frontend running on a different port

# --- Configure Gemini API ---
API_KEY = os.environ.get("GEMINI_API_KEY", "")
MODEL_NAME = "gemini-3.5-flash"

if API_KEY:
    genai.configure(api_key=API_KEY)


ALLOWED_EXTENSIONS = {".txt", ".docx", ".pdf"}


def allowed_file(filename: str) -> bool:
    """Check if the file has an allowed extension."""
    return any(filename.lower().endswith(ext) for ext in ALLOWED_EXTENSIONS)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from a PDF file."""
    reader = PdfReader(io.BytesIO(file_bytes))
    text_parts = []
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text_parts.append(page_text)
    return "\n".join(text_parts)


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from a DOCX file."""
    doc = Document(io.BytesIO(file_bytes))
    text_parts = []
    for paragraph in doc.paragraphs:
        if paragraph.text:
            text_parts.append(paragraph.text)
    return "\n".join(text_parts)


def extract_text_from_txt(file_bytes: bytes) -> str:
    """Extract text from a TXT file (UTF-8)."""
    return file_bytes.decode("utf-8")


def build_prompt(text_content: str, question_count: int = 10, question_types: list = None) -> str:
    """Build a prompt for Gemini to generate quiz questions of specified types."""
    if question_types is None:
        question_types = ["multiple_choice"]

    # Build type descriptions
    type_descriptions = []
    if "multiple_choice" in question_types:
        type_descriptions.append(
            'Multiple Choice ("type": "multiple_choice"): Must include "options" with keys A,B,C,D and "correct_answer" as the letter of the correct choice.'
        )
    if "fill_in_blank" in question_types:
        type_descriptions.append(
            'Fill in the Blank ("type": "fill_in_blank"): A sentence with a blank (use "_____" in the question text). '
            'Include "correct_answer" as the exact word or short phrase that fills the blank. Do NOT include an "options" field.'
        )
    if "short_answer" in question_types:
        type_descriptions.append(
            'Short Answer ("type": "short_answer"): An open-ended question. Include "correct_answer" as the expected answer '
            '(1–3 sentences). Do NOT include an "options" field.'
        )

    types_text = "\n".join(f"  - {desc}" for desc in type_descriptions)

    # Distribute questions roughly evenly across selected types
    type_names = ", ".join(question_types)

    return f"""You are an intelligent exam generation system. Based on the text content below, generate {question_count} questions.

Question types to include (distribute them roughly evenly): {type_names}

STRICT REQUIREMENTS — JSON ONLY:
Return ONLY a JSON array, with no additional explanatory text. Each element in the array must be an object with the following structure,
depending on the "type" field:

{types_text}

Every question object must have these common fields:
- "id": <sequential number, starting from 1>
- "type": "<one of: {type_names}>"
- "question": "<question content>"
- "correct_answer": "<the correct answer>"
- "explanation": "<brief explanation of why that answer is correct>"

NOTES:
- Distribute the {question_count} questions roughly evenly across the selected types.
- For multiple_choice: ensure exactly 4 choices (A, B, C, D), only ONE correct answer.
- For fill_in_blank: use "_____" to mark the blank in the question text.
- For short_answer: ask concise open-ended questions, correct_answer should be 1–3 sentences.
- Questions must be based on the provided content.
- Return the entire output as a valid JSON array, with no other text.

TEXT CONTENT:
---
{text_content[:30000]}
---"""


def parse_gemini_response(raw_text: str) -> list:
    """Try to extract a valid JSON array from Gemini's response."""
    raw_text = raw_text.strip()
    # Remove markdown code fences if present
    if raw_text.startswith("```"):
        lines = raw_text.split("\n")
        # Remove first line (```json or ```) and last line (```)
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        raw_text = "\n".join(lines).strip()

    # Find first '[' and last ']'
    start = raw_text.find("[")
    end = raw_text.rfind("]")
    if start != -1 and end != -1 and end > start:
        raw_text = raw_text[start:end + 1]

    try:
        questions = json.loads(raw_text)
        if isinstance(questions, list):
            return questions
    except json.JSONDecodeError:
        pass
    return []


@app.route("/")
def index():
    """API-only mode — frontend is served by Next.js on a separate port."""
    return jsonify({
        "status": "ok",
        "message": "AI Quiz Generator API is running. Use the Next.js frontend at http://localhost:3000",
        "endpoints": {
            "generate_quiz": "POST /api/generate",
            "grade_short_answer": "POST /api/grade-short-answer"
        }
    })


@app.route("/api/generate", methods=["POST"])
def generate_quiz():
    # --- Check API Key ---
    if not API_KEY:
        return jsonify({"error": "GEMINI_API_KEY is not configured. Please set the GEMINI_API_KEY environment variable."}), 500

    # --- Get uploaded file ---
    if "file" not in request.files:
        return jsonify({"error": "No file found. Please upload a .txt, .docx, or .pdf file."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Unsupported file type. Please upload a .txt, .docx, or .pdf file."}), 400

    # --- Read file content (binary first) ---
    file_bytes = file.read()
    if len(file_bytes) == 0:
        return jsonify({"error": "File is empty. Please upload a file with content."}), 400

    fn_lower = file.filename.lower()

    # --- Extract text based on file type ---
    try:
        if fn_lower.endswith(".txt"):
            text_content = file_bytes.decode("utf-8")
        elif fn_lower.endswith(".pdf"):
            text_content = extract_text_from_pdf(file_bytes)
        elif fn_lower.endswith(".docx"):
            text_content = extract_text_from_docx(file_bytes)
        else:
            # Should not reach here due to allowed_file check above
            return jsonify({"error": "Unsupported file type."}), 400
    except UnicodeDecodeError:
        return jsonify({"error": "Cannot read .txt file. Ensure the file is UTF-8 encoded."}), 400
    except Exception as e:
        return jsonify({"error": f"Cannot extract text from file: {str(e)}"}), 400

    if not text_content.strip():
        return jsonify({"error": "No extractable text found in the file. Please upload a file with text content."}), 400

    # --- Get optional question count ---
    question_count = request.form.get("question_count", 10)
    try:
        question_count = int(question_count)
        question_count = max(1, min(question_count, 30))  # clamp 1-30
    except (ValueError, TypeError):
        question_count = 10

    # --- Get optional question types ---
    question_types = request.form.getlist("question_types")
    if not question_types:
        question_types = ["multiple_choice"]  # default to MCQ only
    # Validate against allowed types
    ALLOWED_TYPES = {"multiple_choice", "fill_in_blank", "short_answer"}
    question_types = [t for t in question_types if t in ALLOWED_TYPES]
    if not question_types:
        question_types = ["multiple_choice"]

    # --- Call Gemini API ---
    try:
        model = genai.GenerativeModel(MODEL_NAME)
        prompt = build_prompt(text_content, question_count, question_types)
        response = model.generate_content(prompt)
        raw_output = response.text
    except Exception as e:
        return jsonify({"error": f"Error calling Gemini API: {str(e)}"}), 500

    # --- Parse response ---
    questions = parse_gemini_response(raw_output)
    if not questions:
        # Return raw text for debugging if parsing fails
        return jsonify({
            "error": "Unable to parse Gemini response. Please try again.",
            "raw_response": raw_output[:500]
        }), 500

    return jsonify({
        "success": True,
        "questions": questions,
        "total": len(questions)
    })


@app.route("/api/grade-short-answer", methods=["POST"])
def grade_short_answer():
    """Grade a short answer by calling Gemini to evaluate the student's response against the model answer."""
    if not API_KEY:
        return jsonify({"error": "GEMINI_API_KEY is not configured."}), 500

    data = request.get_json()
    if not data:
        return jsonify({"error": "Invalid request. Expected JSON body."}), 400

    user_answer = (data.get("user_answer") or "").strip()
    question = (data.get("question") or "").strip()
    model_answer = (data.get("model_answer") or "").strip()

    if not user_answer:
        return jsonify({"success": True, "score": "incorrect", "feedback": "No answer provided."})

    if not question or not model_answer:
        return jsonify({"error": "Missing question or model_answer fields."}), 400

    prompt = f"""You are an expert grading assistant. Evaluate the student's short answer against the model answer for the question below. Be fair and generous — if the student captures the key concepts and ideas even with different wording or phrasing, consider it correct or at least partially correct.

Question:
{question}

Model Answer (reference):
{model_answer}

Student's Answer:
{user_answer}

Return ONLY a JSON object (no markdown, no other text) with exactly these fields:
- "score": one of "correct", "partial", or "incorrect"
- "feedback": a brief 1–2 sentence explanation of why you gave that score

JSON:"""

    try:
        model = genai.GenerativeModel(MODEL_NAME)
        response = model.generate_content(prompt)
        raw = response.text.strip()

        # Parse JSON from response
        if raw.startswith("```"):
            lines = raw.split("\n")
            if lines and lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            raw = "\n".join(lines).strip()

        # Try to find JSON object
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1 and end > start:
            raw = raw[start:end + 1]

        result = json.loads(raw)
        return jsonify({
            "success": True,
            "score": result.get("score", "incorrect"),
            "feedback": result.get("feedback", "No feedback available.")
        })
    except (json.JSONDecodeError, Exception) as e:
        return jsonify({
            "success": True,
            "score": "incorrect",
            "feedback": f"(AI grading unavailable — could not parse response: {str(e)[:100]})"
        })


if __name__ == "__main__":
    print("🚀 Quiz Generator running at http://localhost:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)
