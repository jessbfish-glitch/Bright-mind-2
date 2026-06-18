"""
POC test_core.py - Verify ALL 5 integrations for the AI Assistant app.

Covers:
  1) Text chat with conversation memory (LlmChat)
  2) Vision: image upload -> analysis (ImageContent)
  3) PDF Q&A: PDF upload -> summary (FileContentWithMimeType)
  4) OpenAI image generation (gpt-image-1)
  5) Gemini Nano Banana image generation (gemini-3.1-flash-image-preview)

Run: python test_core.py
"""
import asyncio
import base64
import os
import sys
import tempfile
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

API_KEY = os.environ.get("EMERGENT_LLM_KEY")
assert API_KEY, "EMERGENT_LLM_KEY missing"

from emergentintegrations.llm.chat import (
    LlmChat,
    UserMessage,
    ImageContent,
    FileContentWithMimeType,
)
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration


# ---------------- helpers ----------------
def _ok(short):
    return f"OK ({short})"


def _short(s, n=120):
    s = str(s).replace("\n", " ")
    return s[:n] + ("..." if len(s) > n else "")


async def _make_sample_image_png() -> str:
    """Create a simple 256x256 PNG and return its path."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        import subprocess
        subprocess.run(
            ['pip', 'install', '--quiet', 'Pillow'],
            check=False, capture_output=True,
        )
        from PIL import Image, ImageDraw

    img = Image.new("RGB", (256, 256), color=(30, 144, 255))
    draw = ImageDraw.Draw(img)
    # Draw a yellow sun
    draw.ellipse((80, 50, 176, 146), fill=(255, 215, 0))
    # Draw green hills
    draw.polygon([(0, 256), (0, 180), (90, 140), (180, 180), (256, 150), (256, 256)],
                 fill=(34, 139, 34))
    path = tempfile.mktemp(suffix=".png")
    img.save(path)
    return path


def _make_sample_pdf() -> str:
    """Create a small PDF with known content."""
    try:
        from reportlab.pdfgen import canvas
    except ImportError:
        import subprocess
        subprocess.run(
            ['pip', 'install', '--quiet', 'reportlab'],
            check=False, capture_output=True,
        )
        from reportlab.pdfgen import canvas

    path = tempfile.mktemp(suffix=".pdf")
    c = canvas.Canvas(path)
    c.setFont("Helvetica", 14)
    c.drawString(100, 750, "Emergent AI POC Document")
    c.drawString(100, 720, "Topic: Photosynthesis")
    c.drawString(100, 690, "Photosynthesis is the process by which plants convert")
    c.drawString(100, 670, "sunlight, water, and carbon dioxide into glucose and oxygen.")
    c.drawString(100, 640, "Key inputs: sunlight, H2O, CO2")
    c.drawString(100, 620, "Key outputs: glucose (C6H12O6), O2")
    c.drawString(100, 590, "Chlorophyll in chloroplasts captures the light energy.")
    c.save()
    return path


# ---------------- tests ----------------
async def test_text_chat():
    print("\n[1] Text chat with memory...")
    chat = LlmChat(
        api_key=API_KEY,
        session_id="poc-text-1",
        system_message="You are a concise helpful assistant. Answer in <=2 sentences.",
    ).with_model("openai", "gpt-5.1")

    r1 = await chat.send_message(UserMessage(text="My name is Alex. Remember it."))
    print("  Turn 1:", _short(r1))
    r2 = await chat.send_message(UserMessage(text="What is my name?"))
    print("  Turn 2:", _short(r2))
    assert "alex" in r2.lower(), f"Memory failed: {r2}"
    return _ok("text+memory")


async def test_vision():
    print("\n[2] Vision (image -> analysis)...")
    img_path = await _make_sample_image_png()
    with open(img_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")

    chat = LlmChat(
        api_key=API_KEY,
        session_id="poc-vision-1",
        system_message="You describe images briefly and accurately.",
    ).with_model("openai", "gpt-5.1")

    msg = UserMessage(
        text="Describe the colors and main shapes in this image in 1 sentence.",
        file_contents=[ImageContent(b64)],
    )
    resp = await chat.send_message(msg)
    print("  Response:", _short(resp))
    assert resp and len(resp) > 10, "Empty vision response"
    return _ok("vision")


async def test_pdf():
    print("\n[3] PDF Q&A...")
    pdf_path = _make_sample_pdf()
    chat = LlmChat(
        api_key=API_KEY,
        session_id="poc-pdf-1",
        system_message="You answer questions about provided documents.",
    ).with_model("gemini", "gemini-2.5-pro")

    msg = UserMessage(
        text="In one sentence: what is this document about and what are the key outputs of the process described?",
        file_contents=[FileContentWithMimeType(mime_type="application/pdf", file_path=pdf_path)],
    )
    resp = await chat.send_message(msg)
    print("  Response:", _short(resp))
    low = resp.lower()
    assert ("photosynth" in low or "glucose" in low or "oxygen" in low), f"PDF content not understood: {resp}"
    return _ok("pdf")


async def test_openai_image_gen():
    print("\n[4] OpenAI image generation (gpt-image-1)...")
    gen = OpenAIImageGeneration(api_key=API_KEY)
    images = await gen.generate_images(
        prompt="A minimal flat-style icon of a friendly robot on a purple gradient background",
        model="gpt-image-1",
        number_of_images=1,
    )
    assert images and len(images) > 0, "No images returned"
    assert len(images[0]) > 1000, "Image bytes too small"
    out = tempfile.mktemp(suffix=".png")
    with open(out, "wb") as f:
        f.write(images[0])
    print(f"  Saved {len(images[0])} bytes -> {out}")
    return _ok("openai-image")


async def test_gemini_nano_banana():
    print("\n[5] Gemini Nano Banana image gen (gemini-3.1-flash-image-preview)...")
    chat = LlmChat(
        api_key=API_KEY,
        session_id="poc-gemini-img-1",
        system_message="You are an image generator.",
    ).with_model("gemini", "gemini-3.1-flash-image-preview").with_params(
        modalities=["image", "text"]
    )
    msg = UserMessage(text="A pixel-art banana wearing sunglasses, white background")
    text, images = await chat.send_message_multimodal_response(msg)
    print("  Text:", _short(text))
    assert images and len(images) > 0, "Gemini returned no image"
    img0 = images[0]
    data = img0.get("data") if isinstance(img0, dict) else None
    assert data, "No base64 data in gemini image"
    raw = base64.b64decode(data)
    assert len(raw) > 1000, "Decoded image too small"
    out = tempfile.mktemp(suffix=".png")
    with open(out, "wb") as f:
        f.write(raw)
    print(f"  Saved {len(raw)} bytes -> {out}")
    return _ok("gemini-image")


# ---------------- runner ----------------
async def main():
    results = {}
    tests = [
        ("text_chat", test_text_chat),
        ("vision", test_vision),
        ("pdf", test_pdf),
        ("openai_image", test_openai_image_gen),
        ("gemini_image", test_gemini_nano_banana),
    ]
    for name, fn in tests:
        try:
            results[name] = await fn()
        except Exception as e:
            results[name] = f"FAIL: {type(e).__name__}: {e}"

    print("\n========= RESULTS =========")
    all_ok = True
    for k, v in results.items():
        print(f"  {k:14} -> {v}")
        if not str(v).startswith("OK"):
            all_ok = False
    print("===========================")
    if not all_ok:
        sys.exit(1)
    print("\nALL POC TESTS PASSED ✅")


if __name__ == "__main__":
    asyncio.run(main())
