from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

import pandas as pd


DB_PATH = Path("resume_analyzer.db")


@contextmanager
def connect(db_path: Path = DB_PATH) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def init_db() -> None:
    with connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                target_role TEXT NOT NULL,
                resume_text TEXT NOT NULL,
                job_description TEXT NOT NULL,
                score INTEGER NOT NULL,
                technical_skills TEXT NOT NULL,
                soft_skills TEXT NOT NULL,
                job_skills TEXT NOT NULL,
                matched_skills TEXT NOT NULL,
                missing_skills TEXT NOT NULL,
                strengths TEXT NOT NULL,
                improvements TEXT NOT NULL,
                resources TEXT NOT NULL,
                interview_questions TEXT NOT NULL,
                ai_summary TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )


def upsert_user(name: str, email: str) -> int:
    now = utc_now()
    clean_name = name.strip() or "Anonymous"
    clean_email = email.strip().lower() or "anonymous@example.com"
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO users (name, email, created_at)
            VALUES (?, ?, ?)
            ON CONFLICT(email) DO UPDATE SET name = excluded.name
            """,
            (clean_name, clean_email, now),
        )
        row = conn.execute("SELECT id FROM users WHERE email = ?", (clean_email,)).fetchone()
        return int(row["id"])


def save_analysis(user_id: int, target_role: str, resume_text: str, job_description: str, result: dict) -> int:
    with connect() as conn:
        cursor = conn.execute(
            """
            INSERT INTO analyses (
                user_id, target_role, resume_text, job_description, score,
                technical_skills, soft_skills, job_skills, matched_skills,
                missing_skills, strengths, improvements, resources,
                interview_questions, ai_summary, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                target_role,
                resume_text,
                job_description,
                result["score"],
                dump(result["technical_skills"]),
                dump(result["soft_skills"]),
                dump(result["job_skills"]),
                dump(result["matched_skills"]),
                dump(result["missing_skills"]),
                dump(result["strengths"]),
                dump(result["improvements"]),
                dump(result["resources"]),
                dump(result["interview_questions"]),
                result["ai_summary"],
                utc_now(),
            ),
        )
        return int(cursor.lastrowid)


def load_analyses(limit: int = 100) -> pd.DataFrame:
    with connect() as conn:
        frame = pd.read_sql_query(
            """
            SELECT
                analyses.id,
                users.name,
                users.email,
                analyses.target_role,
                analyses.score,
                analyses.technical_skills,
                analyses.soft_skills,
                analyses.matched_skills,
                analyses.missing_skills,
                analyses.created_at
            FROM analyses
            JOIN users ON users.id = analyses.user_id
            ORDER BY analyses.created_at DESC
            LIMIT ?
            """,
            conn,
            params=(limit,),
        )
    for column in ["technical_skills", "soft_skills", "matched_skills", "missing_skills"]:
        if column in frame:
            frame[column] = frame[column].apply(load_json)
    return frame


def load_analysis(analysis_id: int) -> dict | None:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT analyses.*, users.name, users.email
            FROM analyses
            JOIN users ON users.id = analyses.user_id
            WHERE analyses.id = ?
            """,
            (analysis_id,),
        ).fetchone()
    if row is None:
        return None
    data = dict(row)
    for column in [
        "technical_skills",
        "soft_skills",
        "job_skills",
        "matched_skills",
        "missing_skills",
        "strengths",
        "improvements",
        "resources",
        "interview_questions",
    ]:
        data[column] = load_json(data[column])
    return data


def dump(value) -> str:
    return json.dumps(value, ensure_ascii=True)


def load_json(value: str):
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return []


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")
