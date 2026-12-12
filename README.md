# AI Notes App

ITE 386 Activity 1: a Dockerized notes app with local AI features.

## Stack
- Frontend: React (Vite), port 3000
- Backend: FastAPI (Python), port 8000
- Database: PostgreSQL 16 (named volume `pgdata`)
- AI: Ollama running `qwen2.5:3b` (named volume `ollama_data`)

## How to run
1. Copy `.env.example` to `.env` and set your own password.
2. Start everything:

    docker compose up -d --build

3. Download the AI model (first time only):

    docker compose exec ollama ollama pull qwen2.5:3b

4. Open:
   - App: http://localhost:3000
   - API docs: http://localhost:8000/docs
   - Health check: http://localhost:8000/api/health

## Stop
    docker compose down

Do not use `-v`: it deletes your notes and the downloaded model.

## Features
- Create, view, edit, and delete notes
- AI: Summarize and Generate Tags (saved to the database)
- Friendly "AI is currently unavailable" message if the model is down