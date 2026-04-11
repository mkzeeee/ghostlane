import base64
import json
import mimetypes
import os
from datetime import datetime, timezone
from pathlib import Path

from openai import OpenAI

client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))


def answer_mcq_from_image(image_path: str, model: str = "gpt-4o", knowledge_source: str = "BABOK Guide") -> dict:
    path = Path(image_path)

    if not path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    file_size_kb = path.stat().st_size / 1024
    print(f"\n{'=' * 60}")
    print(f"[SOLVER] Image: {image_path}")
    print(f"[SOLVER] File size: {file_size_kb:.1f} KB")
    print(f"[SOLVER] Model: {model}")

    mime_type, _ = mimetypes.guess_type(path.name)
    if mime_type is None:
        mime_type = "image/jpeg"

    image_b64 = base64.b64encode(path.read_bytes()).decode("utf-8")
    data_url = f"data:{mime_type};base64,{image_b64}"

    prompt = f"""
You are reading a screenshot of a multiple-choice exam question.

The exam is based on the {knowledge_source} and is designed to test knowledge of the concepts, techniques, and practices defined within it.

Your job:
1. Extract the question number if visible on screen (e.g. "7", "Q7", "12 of 50"). Return null if not shown.
2. Extract the question text exactly as clearly as possible.
3. Extract all answer choices in order.
4. Identify the single best correct answer according to the {knowledge_source}.
   Note: there may be more than one plausible answer — choose the MOST correct one.
5. Return ONLY valid JSON in this exact schema:

{{
  "question_number": "string or null",
  "question": "string",
  "choices": ["choice 1", "choice 2", "choice 3", "choice 4"],
  "correct_answer": "one of the choices exactly",
  "explanation": "brief explanation grounded in {knowledge_source} principles"
}}

Important:
- Do not add markdown.
- Do not add code fences.
- If text is slightly unclear, reconstruct it carefully from context.
"""

    print(f"[SOLVER] Sending image to OpenAI...")
    response = client.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {
                        "type": "image_url",
                        "image_url": {"url": data_url, "detail": "high"},
                    },
                ],
            }
        ],
        max_tokens=1024,
    )

    text = response.choices[0].message.content.strip()

    print(f"\n[SOLVER] Raw model response:")
    print(f"{text}")
    print(f"{'=' * 60}\n")

    try:
        result = json.loads(text)
    except json.JSONDecodeError as e:
        print(f"[SOLVER] ERROR: Could not parse JSON from model output")
        raise ValueError(
            f"Model did not return valid JSON.\nRaw output:\n{text}"
        ) from e

    choices = result.get("choices", [])
    correct_answer = result.get("correct_answer", "")

    print(f"[SOLVER] Question: {result.get('question', '')[:120]}")
    print(f"[SOLVER] Choices:")
    for i, c in enumerate(choices):
        print(f"  {chr(65 + i)}. {c}")
    print(f"[SOLVER] Correct answer: {correct_answer}")

    answer_letter = ""
    if correct_answer and choices:
        for i, choice in enumerate(choices):
            if choice.strip().lower() == correct_answer.strip().lower():
                answer_letter = chr(ord("A") + i)
                break
        if not answer_letter and choices:
            print(
                f"[SOLVER] WARNING: correct_answer not found in choices list — defaulting to A"
            )
            answer_letter = "A"

    print(f"[SOLVER] Answer letter resolved: {answer_letter}")

    question = result.get("question", "")
    words = question.split()
    question_preview = " ".join(words[:8]) + ("..." if len(words) > 8 else "")

    result["answer_letter"] = answer_letter
    result["question_preview"] = question_preview
    result["processed_at"] = datetime.now(timezone.utc).isoformat()

    return result
