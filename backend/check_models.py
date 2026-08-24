import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

# Initialize the client with your key
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("\n--- MODELS AVAILABLE TO YOUR KEY ---")
try:
    for model in client.models.list():
        print(model.name)
except Exception as e:
    print(f"Error connecting: {e}")
print("------------------------------------\n")