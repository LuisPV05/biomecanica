import csv
import io
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

import physics

DB_PATH = Path(__file__).parent / "reports.db"

app = FastAPI(title="Biomecánica TFG API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def init_db() -> None:
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            created_at TEXT NOT NULL,
            exercise_id TEXT NOT NULL,
            payload_json TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()


init_db()


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class ReportRequest(BaseModel):
    exerciseId: str
    params: Dict[str, Any] = Field(default_factory=dict)
    metrics: Dict[str, Any] = Field(default_factory=dict)
    curve: List[Dict[str, Any]] = Field(default_factory=list)


class ReportResponse(BaseModel):
    id: int
    createdAt: str


class LegExtensionRequest(BaseModel):
    params: Dict[str, Any] = Field(default_factory=dict)
    samples: int = 91


@app.get("/api/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="biomecanica-tfg", version="1.1.0")


@app.get("/api/exercises")
def list_exercises() -> List[Dict[str, Any]]:
    return [
        {
            "id": "pendulum",
            "name": "Prensa pendular",
            "category": "máquina de placas",
            "variableResistance": True,
            "source": "gravedad + brazo variable",
        },
        {
            "id": "biceps",
            "name": "Curl de bíceps con mancuerna",
            "category": "peso libre",
            "variableResistance": True,
            "source": "gravedad + ángulo codo",
        },
        {
            "id": "pulldown",
            "name": "Jalón al pecho en polea alta",
            "category": "polea",
            "variableResistance": False,
            "source": "tensión constante de cable",
        },
        {
            "id": "legext",
            "name": "Extensión de cuádriceps en máquina",
            "category": "máquina con leva",
            "variableResistance": True,
            "source": "perfil de leva r(φ)",
        },
    ]


@app.post("/api/simulate/leg-extension")
def simulate_leg_extension(req: LegExtensionRequest) -> Dict[str, Any]:
    state = physics.leg_extension_state(req.params)
    curve = physics.leg_extension_curve(req.params, req.samples)
    return {"state": state, "curve": curve}


@app.post("/api/simulate/pendulum")
def simulate_pendulum(params: Dict[str, Any]) -> Dict[str, Any]:
    return {"state": physics.pendulum_press_state(params)}


@app.post("/api/reports", response_model=ReportResponse)
def create_report(req: ReportRequest) -> ReportResponse:
    created_at = datetime.now(timezone.utc).isoformat()
    payload = req.model_dump()

    conn = sqlite3.connect(DB_PATH)
    cur = conn.execute(
        "INSERT INTO reports (created_at, exercise_id, payload_json) VALUES (?, ?, ?)",
        (created_at, req.exerciseId, json.dumps(payload, ensure_ascii=False)),
    )
    report_id = cur.lastrowid
    conn.commit()
    conn.close()

    return ReportResponse(id=int(report_id), createdAt=created_at)


@app.get("/api/reports")
def list_reports() -> List[Dict[str, Any]]:
    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute(
        "SELECT id, created_at, exercise_id FROM reports ORDER BY id DESC LIMIT 100"
    ).fetchall()
    conn.close()

    return [{"id": r[0], "createdAt": r[1], "exerciseId": r[2]} for r in rows]


@app.get("/api/reports/{report_id}")
def get_report(report_id: int) -> Dict[str, Any]:
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute(
        "SELECT id, created_at, exercise_id, payload_json FROM reports WHERE id = ?",
        (report_id,),
    ).fetchone()
    conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Report not found")

    return {
        "id": row[0],
        "createdAt": row[1],
        "exerciseId": row[2],
        "payload": json.loads(row[3]),
    }


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: int) -> Dict[str, Any]:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.execute("DELETE FROM reports WHERE id = ?", (report_id,))
    deleted = cur.rowcount
    conn.commit()
    conn.close()

    if deleted == 0:
        raise HTTPException(status_code=404, detail="Report not found")

    return {"deleted": True, "id": report_id}


@app.get("/api/reports/{report_id}/csv")
def export_report_csv(report_id: int) -> Response:
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute(
        "SELECT id, created_at, exercise_id, payload_json FROM reports WHERE id = ?",
        (report_id,),
    ).fetchone()
    conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Report not found")

    payload = json.loads(row[3])
    curve = payload.get("curve") or []
    metrics = payload.get("metrics") or {}
    params = payload.get("params") or {}

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=";")

    writer.writerow(["Report ID", row[0]])
    writer.writerow(["Created at", row[1]])
    writer.writerow(["Exercise", row[2]])
    writer.writerow([])

    writer.writerow(["PARAMS"])
    for k, v in params.items():
        writer.writerow([k, v])
    writer.writerow([])

    writer.writerow(["METRICS"])
    for k, v in metrics.items():
        writer.writerow([k, v])
    writer.writerow([])

    if curve:
        writer.writerow(["CURVE"])
        keys = sorted({k for point in curve for k in point.keys()})
        writer.writerow(keys)
        for point in curve:
            writer.writerow([point.get(k, "") for k in keys])

    filename = f"informe_{report_id}.csv"
    return Response(
        content=buf.getvalue().encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/stats")
def stats() -> Dict[str, Any]:
    conn = sqlite3.connect(DB_PATH)
    total = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
    rows = conn.execute(
        "SELECT exercise_id, COUNT(*) FROM reports GROUP BY exercise_id"
    ).fetchall()
    conn.close()

    by_exercise = {r[0]: r[1] for r in rows}
    return {"totalReports": total, "byExercise": by_exercise}
