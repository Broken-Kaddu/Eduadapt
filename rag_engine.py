import os
import json
import re
from pathlib import Path

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.vectorstores import FAISS


class RAGModule:
    def __init__(self, pdf_path):
        pdf_file = Path(pdf_path)

        if not pdf_file.is_file():
            raise FileNotFoundError(f"PDF not found: {pdf_file}")

        print(f"Loading document: {pdf_file}")

        # Load PDF
        loader = PyPDFLoader(str(pdf_file))
        docs = loader.load()

        # Split document
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=800,
            chunk_overlap=100
        )

        chunks = splitter.split_documents(docs)

        # API Key
        api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")

        if not api_key:
            raise ValueError("Please set GOOGLE_API_KEY")

        # Embeddings
        self.embeddings = GoogleGenerativeAIEmbeddings(
            model="gemini-embedding-001",
            google_api_key=api_key
        )

        print("Generating embeddings and indexing...")

        self.vector_db = FAISS.from_documents(chunks, self.embeddings)

        print("Indexing complete.")

        # LLM
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.3
        )

    def retrieve_for_backend(self, user_query):
        # Get more chunks to detect multiple topics if present
        docs = self.vector_db.similarity_search(user_query, k=6)

        extracted_text = "\n".join([doc.page_content for doc in docs])

        prompt = f"""
User Query: {user_query}

Analyze the retrieved PDF content.

IMPORTANT:
- If the content contains MULTIPLE separate topics/solutions, return them inside a "topics" array.
- If the content contains only ONE topic, do NOT use "topics". Return one direct object.

Return VALID JSON ONLY.

For MULTIPLE topics format:

{{
  "multiple_topics": true,
  "topics": [
    {{
      "topic_name": "",
      "definition": "",
      "problem_statement": "",
      "ml_solution": "",
      "techniques_used": [],
      "workflow": "",
      "benefits": [],
      "challenges": [],
      "example_use_case": "",
      "detailed_summary": ""
    }}
  ]
}}

For SINGLE topic format:

{{
  "multiple_topics": false,
  "definition": "",
  "problem_statement": "",
  "ml_solution": "",
  "techniques_used": [],
  "workflow": "",
  "benefits": [],
  "challenges": [],
  "example_use_case": "",
  "detailed_summary": ""
}}

Rules:
- Use only PDF content
- If missing info write "Not mentioned"
- Arrays must remain arrays
- Return only JSON

Content:
{extracted_text}
"""

        response = self.llm.invoke(prompt).content.strip()

        # Clean markdown fences if model adds them
        response = re.sub(r"^```json", "", response.strip(), flags=re.IGNORECASE)
        response = re.sub(r"^```", "", response.strip())
        response = re.sub(r"```$", "", response.strip())

        try:
            parsed = json.loads(response)
        except Exception:
            parsed = {
                "multiple_topics": False,
                "definition": "Parsing failed",
                "problem_statement": "",
                "ml_solution": "",
                "techniques_used": [],
                "workflow": "",
                "benefits": [],
                "challenges": [],
                "example_use_case": "",
                "detailed_summary": response
            }

        return {
            "status": "success",
            "query": user_query,
            "ground_truth": parsed
        }


def pick_pdf():
    pdfs = list(Path(".").glob("*.pdf"))

    if pdfs:
        return pdfs[0]

    raise FileNotFoundError("No PDF found in current folder.")


if __name__ == "__main__":
    try:
        rag = RAGModule(pick_pdf())

        query = "AI in Education"

        result = rag.retrieve_for_backend(query)

        print("\n--- RESULT ---")
        print(json.dumps(result, indent=4))

    except Exception as e:
        print("Error:", e)
