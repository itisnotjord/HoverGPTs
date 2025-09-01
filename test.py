import os
import sys
from PIL import Image
import base64
from io import BytesIO
import time
import re
import requests
import tempfile
from dotenv import load_dotenv

# Load environment variables from .env.local
load_dotenv('.env.local')

SYSTEM_PROMPT = (
    "You are HoverGPT, a helpful AI assistant. You receive a screenshot of the user's screen and, optionally, a user question. "
    "Your job is to analyze the screenshot and provide helpful, contextual responses. "
    "Be concise but thorough. If the user asks a specific question, answer it directly. "
    "If no question is provided, describe what you see on the screen in a helpful way."
)

def encode_image(image_path):
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode("utf-8")

def gpt4o_response(text, image_path):
    base64_image = encode_image(image_path)
    api_key = os.getenv('OPEN_API_KEY')  
    headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
    t = time.time()
    payload = {
        "model": "gpt-4o",
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": text},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}},
                ],
            },
        ],
        "max_tokens": 1000,
    }
    response = requests.post(
        "https://api.openai.com/v1/chat/completions", headers=headers, json=payload
    )
    t_end = time.time()
    out = response.json()
    if "error" in out:
        error_msg = out["error"]["message"]
        print(f"An error occurred with the OpenAI API: {error_msg}")
        print("$!$error")
        print("^@^0")
        return
    output = out["choices"][0]["message"]["content"]
    tok_speed = len(output.split(" ")) / (t_end - t)
    model = "openai"
    print(output)
    print("$!$" + model)
    print("^@^" + str(tok_speed))

def process_data(model, text, image_data_url):
    combined_prompt = text
    response = gpt4o_response(
        combined_prompt, tempfile.gettempdir() + "/screenshot.png"
    )
    # Clean up temporary image file if needed
    # os.remove("temp_image.png")
    # return response

# Parse command line arguments
info = sys.argv[1]
datum = info.split("$!$")
if len(datum) >= 2:
    model = datum[0]
    prompt = datum[1]
else:
    # Fallback if the format is not correct
    model = "OpenAI"
    prompt = info

image_data_url = sys.argv[2]
model = model.lower()
output = process_data(model, prompt, image_data_url)
