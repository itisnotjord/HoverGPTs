# HoverGPT

**HoverGPT** is an AI desktop assistant for macOS, built with Next.js, React, Electron, and Python. It supports real-time chat with dynamic model selection, persistent conversation storage using AWS DynamoDB, and can capture screenshots of your desktop to provide context-aware AI responses.

---

## Features
-  **Desktop Integration:** Runs as a native macOS app via Electron
-  **Chat Interface:** Real-time chat with AI, supporting text input
-  **AI Model Selection:** Integrates Python-based LLMs (OpenAI and finetuned models)
-  **Persistent Storage:** Uses AWS DynamoDB to store conversations
-  **Screenshot Context:** Captures and processes screen context for smarter, more relevant AI responses
-  **Secure:** Environment variables and credentials are never committed

---

## Tech Stack
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Node.js (Electron), Python
- **Database:** AWS DynamoDB

---

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- Python 3.8+
- AWS credentials with DynamoDB access
- OpenAI API key 

### Installation
```bash
git clone https://github.com/itisnotjord/HoverGPT.git
cd HoverGPT
npm install
pip install -r requirements.txt
```

### Running the App
```bash
npm run dev
```
This will start both the Next.js frontend and the Electron desktop app.

---

## Project Structure
- `src/pages/` — Next.js pages (routes)
- `src/components/` — React UI components
- `main/` — Electron and backend logic
- `ai_processor.py` — Python AI script

---

## Author
- [@itisnotjord](https://github.com/itisnotjord)

---

## License
MIT
