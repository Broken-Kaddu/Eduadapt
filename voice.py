import tkinter as tk
from tkinter import messagebox, filedialog
import speech_recognition as sr
import google.generativeai as genai
import pyttsx3
from PyPDF2 import PdfReader

# 🔑 API KEY
genai.configure(api_key="AIzaSyB8w5PJfXaUSUokilXMjaMzIfj8YIkwv9c")
model = genai.GenerativeModel("gemini-2.5-flash")

# 🎤 Speech
recognizer = sr.Recognizer()
mic = sr.Microphone()

# 🔊 Voice engine
engine = pyttsx3.init()
engine.setProperty('rate', 170)

# Globals
stop_listening = None
audio_data = []
topics = []
current_topic_index = 0
is_speaking = False


# 🔊 Speak function
def speak(text):
    global is_speaking
    is_speaking = True
    status_label.config(text="Speaking... 🔊")
    root.update()

    engine.say(text)
    engine.runAndWait()

    is_speaking = False


# 🧠 Extract topics
def extract_topics(text):
    topics = []

    lines = text.split("\n")

    for line in lines:
        line = line.strip()

        # Pick lines like "Recursion:"
        if line.endswith(":") and len(line) < 60:
            topic = line.replace(":", "").strip()
            topics.append(topic)

    # Remove duplicates
    topics = list(dict.fromkeys(topics))

    return topics

# 📄 Upload textbook
def upload_textbook():
    global topics, current_topic_index

    file_path = filedialog.askopenfilename(
        filetypes=[("Text/PDF files", "*.txt *.pdf")]
    )

    if not file_path:
        return

    content = ""

    if file_path.endswith(".txt"):
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()

    elif file_path.endswith(".pdf"):
        reader = PdfReader(file_path)
        for page in reader.pages:
            content += page.extract_text() or ""

    else:
        messagebox.showerror("Error", "Unsupported file type")
        return

    topics = extract_topics(content)

    if not topics:
        messagebox.showerror("Error", "No topics found")
        return

    current_topic_index = 0
    ask_next_topic()


# 🔊 Ask topic
def ask_next_topic():
    if current_topic_index < len(topics):
        topic = topics[current_topic_index]

        status_label.config(text=f"Explain: {topic}")
        root.update()

        speak(f"Explain the concept of {topic}")

    else:
        status_label.config(text="All topics completed 🎉")
        speak("Great job. You completed all topics.")


# 🎤 Start recording
def start_recording():
    global stop_listening, audio_data

    if is_speaking:
        messagebox.showwarning("Wait", "Wait until voice finishes")
        return

    audio_data = []
    status_label.config(text="Recording... 🎤")

    def callback(recognizer, audio):
        audio_data.append(audio)

    stop_listening = recognizer.listen_in_background(mic, callback)


# ⏹ Stop recording
def stop_recording():
    global stop_listening

    if stop_listening:
        stop_listening(wait_for_stop=False)
        status_label.config(text="Processing... ⏳")
        root.update()

        process_audio()
    else:
        messagebox.showwarning("Warning", "Not recording!")


# 🔊 Process audio
def process_audio():
    try:
        full_text = ""

        for audio in audio_data:
            try:
                text = recognizer.recognize_google(audio)
                full_text += " " + text
            except:
                continue

        full_text = full_text.strip()

        raw_text_box.delete("1.0", tk.END)
        raw_text_box.insert(tk.END, full_text)

        corrected = correct_speech_errors(full_text)

        clean_text_box.delete("1.0", tk.END)
        clean_text_box.insert(tk.END, corrected)

        status_label.config(text="Confirm your answer 👀")

    except Exception as e:
        status_label.config(text="Error ❌")
        messagebox.showerror("Error", str(e))


# 🧠 Correct transcription errors
def correct_speech_errors(raw_text):
    prompt = f"""
You are a speech correction engine.

- Fix ONLY transcription errors
- DO NOT add information
- DO NOT rephrase
- Keep structure same

Return ONLY corrected sentence..

Input:
{raw_text}
"""
    response = model.generate_content(prompt)
    return response.text.strip()


# ✅ Accept answer
def accept_text():
    global current_topic_index

    final_text = clean_text_box.get("1.0", tk.END).strip()

    messagebox.showinfo("Accepted ✅", final_text)

    current_topic_index += 1
    ask_next_topic()


# 🔁 Retry
def retry():
    raw_text_box.delete("1.0", tk.END)
    clean_text_box.delete("1.0", tk.END)
    status_label.config(text="Try again 🎤")


# UI
root = tk.Tk()
root.title("AI Explanation Coach")
root.geometry("520x520")

tk.Label(root, text="🎤 AI Explanation Coach", font=("Arial", 16)).pack(pady=10)

tk.Button(root, text="Upload Textbook 📚", command=upload_textbook).pack(pady=5)

tk.Button(root, text="Start Recording 🎤", command=start_recording).pack(pady=5)
tk.Button(root, text="Stop Recording ⏹", command=stop_recording).pack(pady=5)

status_label = tk.Label(root, text="Idle", fg="blue")
status_label.pack(pady=5)

tk.Label(root, text="Raw Text:").pack()
raw_text_box = tk.Text(root, height=3, width=55)
raw_text_box.pack()

tk.Label(root, text="Corrected Text:").pack()
clean_text_box = tk.Text(root, height=3, width=55)
clean_text_box.pack()

tk.Button(root, text="Accept ✅", command=accept_text).pack(pady=5)
tk.Button(root, text="Retry 🔁", command=retry).pack(pady=5)

root.mainloop()
