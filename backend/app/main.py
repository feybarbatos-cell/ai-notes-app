from datetime import datetime
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import Note
from . import ai

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Notes API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class NoteIn(BaseModel):
    title: str
    content: str


class NoteOut(BaseModel):
    id: int
    title: str
    content: str
    summary: Optional[str] = None
    tags: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


def get_note_or_404(note_id: int, db: Session) -> Note:
    note = db.get(Note, note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


@app.get("/api/notes", response_model=list[NoteOut])
def list_notes(db: Session = Depends(get_db)):
    return db.query(Note).order_by(Note.created_at.desc()).all()


@app.post("/api/notes", response_model=NoteOut)
def create_note(data: NoteIn, db: Session = Depends(get_db)):
    note = Note(title=data.title, content=data.content)
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@app.get("/api/notes/{note_id}", response_model=NoteOut)
def get_note(note_id: int, db: Session = Depends(get_db)):
    return get_note_or_404(note_id, db)


@app.put("/api/notes/{note_id}", response_model=NoteOut)
def update_note(note_id: int, data: NoteIn, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    note.title = data.title
    note.content = data.content
    db.commit()
    db.refresh(note)
    return note


@app.delete("/api/notes/{note_id}")
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    db.delete(note)
    db.commit()
    return {"deleted": True}


@app.post("/api/notes/{note_id}/summarize", response_model=NoteOut)
async def summarize_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    try:
        note.summary = await ai.ask_ai(
            f"Summarize this note in 1 to 3 sentences. Reply with the summary only.\n\n{note.content}"
        )
    except Exception:
        raise HTTPException(status_code=503, detail="AI is currently unavailable")
    db.commit()
    db.refresh(note)
    return note


@app.post("/api/notes/{note_id}/tags", response_model=NoteOut)
async def tag_note(note_id: int, db: Session = Depends(get_db)):
    note = get_note_or_404(note_id, db)
    try:
        tags = await ai.ask_ai(
            "Suggest 3 to 5 short tags for this note. "
            "Reply with only the tags separated by commas, no extra text.\n\n"
            f"{note.content}"
        )
    except Exception:
        raise HTTPException(status_code=503, detail="AI is currently unavailable")
    note.tags = tags[:255]
    db.commit()
    db.refresh(note)
    return note


@app.get("/api/health")
async def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    ai_ok = await ai.check_ai()
    return {"database": db_ok, "ai": ai_ok}