from src.loader import load_pdf
from src.chunker import chunk_text
from src.evaluator import evaluate

text = load_pdf("data/sample.pdf")
chunks = chunk_text(text)

result = evaluate("Recursion is when a function calls itself", chunks)

print(result)