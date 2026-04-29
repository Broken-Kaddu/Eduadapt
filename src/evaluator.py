import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

model = genai.GenerativeModel(model_name="gemini-1.5-flash")

def evaluate(clean_text, chunks):
    context = "\n".join(chunks[:3])

    prompt = f"""
User explanation:
{clean_text}

Reference material:
{context}

Evaluate:
- Is it correct?
- What is missing?
- Give improved explanation
"""

    response = model.generate_content(prompt)

    return response.text