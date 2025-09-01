import os
import sys
import time
import requests
import base64
from dotenv import load_dotenv
load_dotenv('.env.local')
SYSTEM_PROMPT = (
    "You are HoverGPT, a helpful AI assistant. You receive a screenshot of the user's screen and, optionally, a user question. "
    "Your job is to analyze the screenshot and provide helpful, contextual responses. "
    "Be concise but thorough. If the user asks a specific question, answer it directly. "
    "If no question is provided, describe what you see on the screen in a helpful way."
)

# Function to encode the image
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
        print("||error")
        print("##0")
        return
    output = out["choices"][0]["message"]["content"]
    tok_speed = len(output.split(" ")) / (t_end - t)
    model = "openai"
    print(output)
    print("||" + model)
    print("##" + str(tok_speed))

def handle_inference(text, image_data_url):
    # Process the query with GPT-4o
    response = gpt4o_response(text, image_data_url)

# Parse command line arguments
if len(sys.argv) < 3:
    print("Error: Insufficient arguments provided")
    print("||error")
    print("##0")
    sys.exit(1)

info = sys.argv[1]
image_data_url = sys.argv[2]

# Extract the prompt from the input
if "||" in info:
    datum = info.split("||")
    if len(datum) >= 2:
        prompt = datum[1]  # Use the prompt part after ||
    else:
        prompt = info
else:
    prompt = info

output = handle_inference(prompt, image_data_url)
