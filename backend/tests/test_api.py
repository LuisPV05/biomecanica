from fastapi.testclient import TestClient
import main

client = TestClient(main.app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_exercises_catalog():
    r = client.get("/api/exercises")
    assert r.status_code == 200
    data = r.json()
    ids = {e["id"] for e in data}
    assert {"pendulum", "biceps", "pulldown", "legext"}.issubset(ids)


def test_create_and_get_report():
    payload = {
        "exerciseId": "legext",
        "params": {"platesMassKg": 80},
        "metrics": {"userWorkJ": 123.4},
        "curve": [{"extensionDeg": 0, "effectiveResistanceKg": 10}],
    }
    r = client.post("/api/reports", json=payload)
    assert r.status_code == 200
    report_id = r.json()["id"]

    r2 = client.get(f"/api/reports/{report_id}")
    assert r2.status_code == 200
    assert r2.json()["payload"]["exerciseId"] == "legext"


def test_stats_and_delete():
    r = client.post(
        "/api/reports",
        json={"exerciseId": "pendulum", "params": {}, "metrics": {"k": 1}, "curve": []},
    )
    rid = r.json()["id"]

    stats_res = client.get("/api/stats")
    assert stats_res.status_code == 200
    assert stats_res.json()["totalReports"] >= 1

    csv_res = client.get(f"/api/reports/{rid}/csv")
    assert csv_res.status_code == 200
    assert "PARAMS" in csv_res.text

    del_res = client.delete(f"/api/reports/{rid}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True
