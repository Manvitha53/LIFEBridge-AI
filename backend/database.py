
import sqlite3
import json
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "lifebridge.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    connection = get_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            emergency_type TEXT,
            urgency TEXT,
            summary TEXT,
            location TEXT NOT NULL,
            description TEXT,
            language TEXT,
            status TEXT DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    existing_columns = {
        row["name"]
        for row in connection.execute(
            "PRAGMA table_info(reports)"
        ).fetchall()
    }

    new_columns = {
        "immediate_safety_steps": "TEXT",
        "recommended_actions": "TEXT",
        "warning": "TEXT"
    }

    for column, data_type in new_columns.items():
        if column not in existing_columns:
            connection.execute(
                f"ALTER TABLE reports ADD COLUMN {column} {data_type}"
            )

    connection.commit()
    connection.close()


def save_report(report):
    connection = get_connection()

    cursor = connection.execute("""
        INSERT INTO reports (
            emergency_type, urgency, summary,
            location, description, language,
            immediate_safety_steps,
            recommended_actions,
            warning
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        report.get("emergency_type", "Emergency"),
        report.get("urgency", "Unknown"),
        report.get("summary", ""),
        report.get("location", ""),
        report.get("description", ""),
        report.get("language", "English"),
        json.dumps(report.get("immediate_safety_steps", [])),
        json.dumps(report.get("recommended_actions", [])),
        report.get("warning", "")
    ))

    report_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return report_id


def get_all_reports():
    connection = get_connection()

    rows = connection.execute(
        "SELECT * FROM reports ORDER BY id DESC"
    ).fetchall()

    connection.close()

    reports = []

    for row in rows:
        report = dict(row)

        for field in [
            "immediate_safety_steps",
            "recommended_actions"
        ]:
            try:
                report[field] = json.loads(report.get(field) or "[]")
            except (json.JSONDecodeError, TypeError):
                report[field] = []

        reports.append(report)

    return reports


def update_report_status(report_id, status):
    connection = get_connection()

    cursor = connection.execute(
        "UPDATE reports SET status = ? WHERE id = ?",
        (status, report_id)
    )

    connection.commit()
    updated = cursor.rowcount > 0
    connection.close()

    return updated
