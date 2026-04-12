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
2. Determine the question type:
   - "single" if exactly one answer is correct.
   - "multiple" if more than one answer must be selected (look for cues like "select all that apply", "choose TWO", "which THREE", "select X answers", etc.).
3. If "multiple", determine how many correct answers are required (num_correct). If "single", set num_correct to null.
4. Extract the question text exactly as clearly as possible.
5. Extract all answer choices in order.
6. Identify the correct answer(s) according to the {knowledge_source}.
   - For "single": provide correct_answer (exact text of the one correct choice).
   - For "multiple": provide correct_answers (array of exact texts of all correct choices).
   Note: there may be several plausible answers — choose only the MOST correct one(s).
7. Return ONLY valid JSON in this exact schema:

{{
  "question_number": "string or null",
  "question_type": "single",
  "num_correct": null,
  "question": "string",
  "choices": ["choice 1", "choice 2", "choice 3", "choice 4"],
  "correct_answer": "one of the choices exactly",
  "correct_answers": [],
  "explanation": "brief explanation grounded in {knowledge_source} principles"
}}

For a multiple-answer question the schema looks like:
{{
  "question_number": "string or null",
  "question_type": "multiple",
  "num_correct": 3,
  "question": "string",
  "choices": ["choice 1", "choice 2", "choice 3", "choice 4", "choice 5"],
  "correct_answer": "first correct choice exactly",
  "correct_answers": ["choice 1", "choice 3", "choice 5"],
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
    question_type = result.get("question_type", "single")
    correct_answer = result.get("correct_answer", "")
    correct_answers_texts = result.get("correct_answers", [])

    print(f"[SOLVER] Question type: {question_type}")
    print(f"[SOLVER] Question: {result.get('question', '')[:120]}")
    print(f"[SOLVER] Choices:")
    for i, c in enumerate(choices):
        print(f"  {chr(65 + i)}. {c}")

    def resolve_letter(text):
        for i, choice in enumerate(choices):
            if choice.strip().lower() == text.strip().lower():
                return chr(ord("A") + i)
        return None

    if question_type == "multiple" and correct_answers_texts:
        correct_answer_letters = []
        for ca_text in correct_answers_texts:
            letter = resolve_letter(ca_text)
            if letter:
                correct_answer_letters.append(letter)
        if not correct_answer_letters:
            print(f"[SOLVER] WARNING: could not resolve any correct_answers — defaulting to A")
            correct_answer_letters = ["A"]
        answer_letter = correct_answer_letters[0]
        print(f"[SOLVER] Correct answers: {correct_answers_texts}")
        print(f"[SOLVER] Correct answer letters: {correct_answer_letters}")
    else:
        # Single answer
        correct_answer_letters = []
        answer_letter = resolve_letter(correct_answer) if correct_answer else ""
        if not answer_letter and choices:
            print(f"[SOLVER] WARNING: correct_answer not found in choices list — defaulting to A")
            answer_letter = "A"
        if answer_letter:
            correct_answer_letters = [answer_letter]
        print(f"[SOLVER] Correct answer: {correct_answer}")
        print(f"[SOLVER] Answer letter resolved: {answer_letter}")

    question = result.get("question", "")
    words = question.split()
    question_preview = " ".join(words[:8]) + ("..." if len(words) > 8 else "")

    result["answer_letter"] = answer_letter
    result["correct_answer_letters"] = correct_answer_letters
    result["question_preview"] = question_preview
    result["processed_at"] = datetime.now(timezone.utc).isoformat()

    return result
