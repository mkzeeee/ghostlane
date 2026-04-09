import base64
import json
import mimetypes
import os
from datetime import datetime, timezone
from pathlib import Path

from openai import OpenAI

client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))


def answer_mcq_from_image(image_path: str, model: str = "gpt-4o-mini") -> dict:
    """
    Takes an image of a multiple-choice question and returns:
    - extracted question text
    - extracted answers
    - correct answer
    - explanation
    - answer_letter (A/B/C/D computed from position)
    - question_preview (first 8 words)
    - processed_at (ISO timestamp)
    """
    path = Path(image_path)

    if not path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    mime_type, _ = mimetypes.guess_type(path.name)
    if mime_type is None:
        mime_type = "image/jpeg"

    image_b64 = base64.b64encode(path.read_bytes()).decode("utf-8")
    data_url = f"data:{mime_type};base64,{image_b64}"

    prompt = """
You are reading a screenshot of a multiple-choice exam question.

The exam uses the latest PMBOK version, and the question is designed to test knowledge of project management concepts.

Your job:
1. Extract the question text exactly as clearly as possible.
2. Extract all answer choices in order.
3. Identify the single best correct answer.
4. Return ONLY valid JSON in this exact schema:

{
  "question": "string",
  "choices": ["choice 1", "choice 2", "choice 3", "choice 4"],
  "correct_answer": "one of the choices exactly",
  "explanation": "brief explanation"
}

Important:
- Do not add markdown.
- Do not add code fences.
- If text is slightly unclear, reconstruct it carefully from context.
"""

    response = client.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": data_url,
                            "detail": "high"
                        },
                    },
                ],
            }
        ],
        max_tokens=1024,
    )

    text = response.choices[0].message.content.strip()

    try:
        result = json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"Model did not return valid JSON.\nRaw output:\n{text}") from e

    choices = result.get("choices", [])
    correct_answer = result.get("correct_answer", "")

    answer_letter = ""
    if correct_answer and choices:
        for i, choice in enumerate(choices):
            if choice.strip().lower() == correct_answer.strip().lower():
                answer_letter = chr(ord("A") + i)
                break
        if not answer_letter and choices:
            answer_letter = "A"

    question = result.get("question", "")
    words = question.split()
    question_preview = " ".join(words[:8]) + ("..." if len(words) > 8 else "")

    result["answer_letter"] = answer_letter
    result["question_preview"] = question_preview
    result["processed_at"] = datetime.now(timezone.utc).isoformat()

    return result
