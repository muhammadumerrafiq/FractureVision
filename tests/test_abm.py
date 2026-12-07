from fastapi.testclient import TestClient
from backend.main import app
from backend.abm.services.abm_service import ABMService
from backend.abm.models.schemas import ABMRunRequest


def make_request(detections=None, width=200, height=200):
    detections = detections or []
    return ABMRunRequest(
        image_id="img-test",
        filename="test.png",
        anatomical_region="Hand",
        image_width=width,
        image_height=height,
        detection_count=len(detections),
        detections=detections,
        inference_time=12.5,
        confidence_threshold=0.23,
    )


def test_abm_initialization_and_empty_detections():
    response = ABMService().run(make_request())
    assert len(response["agent_statuses"]) == 8
    assert response["consensus"]["status"] == "no_candidate_detections"
    assert response["consensus"]["valid_detections"] == 0


def test_abm_assigns_one_detection_to_top_left():
    detection = [{"box_id": 1, "class_name": "fracture", "confidence": 0.82, "box": [10, 10, 40, 40]}]
    response = ABMService().run(make_request(detection))
    assert response["region_results"][0]["candidate_count"] == 1
    assert response["region_assignments"]["TL"][0]["box_id"] == 1


def test_abm_assigns_multiple_detections_to_different_quadrants():
    detections = [
        {"box_id": 1, "class_name": "fracture", "confidence": 0.81, "box": [10, 10, 40, 40]},
        {"box_id": 2, "class_name": "fracture", "confidence": 0.72, "box": [160, 160, 190, 190]},
    ]
    response = ABMService().run(make_request(detections))
    counts = [r["candidate_count"] for r in response["region_results"]]
    assert counts == [1, 0, 0, 1]


def test_abm_rejects_invalid_boxes_and_confidence():
    detections = [
        {"box_id": 1, "class_name": "fracture", "confidence": 1.5, "box": [10, 10, 40, 40]},
        {"box_id": 2, "class_name": "other", "confidence": 0.5, "box": [10, 10, 5, 5]},
    ]
    response = ABMService().run(make_request(detections))
    assert response["verification"]["invalid_detection_count"] == 2
    assert response["verification"]["status"] == "invalid_records"


def test_abm_verification_and_consensus_outputs():
    detections = [{"box_id": 1, "class_name": "fracture", "confidence": 0.77, "box": [20, 20, 80, 80]}]
    response = ABMService().run(make_request(detections))
    assert response["verification"]["valid_detection_count"] == 1
    assert response["consensus"]["valid_detections"] == 1
    assert response["consensus"]["highest_actual_confidence"] == 0.77


def test_abm_coordinator_event_sequence():
    response = ABMService().run(make_request())
    assert [event["sequence"] for event in response["event_timeline"]] == list(range(1, 11))
    assert response["event_timeline"][0]["message"] == "X-ray received"
    assert response["event_timeline"][-1]["message"] == "Final simulation completed"


def test_abm_identical_input_is_deterministic():
    request = make_request([{"box_id": 1, "class_name": "fracture", "confidence": 0.65, "box": [50, 50, 100, 100]}])
    first = ABMService().run(request)
    second = ABMService().run(request)
    assert first["simulation_id"] == second["simulation_id"]
    assert first["consensus"] == second["consensus"]


def test_abm_api_health_and_run():
    client = TestClient(app)
    assert client.get("/api/abm/health").status_code == 200
    payload = {
        "image_id": "api-test",
        "filename": "api.png",
        "anatomic_region": "Hand",
        "image_width": 200,
        "image_height": 200,
        "detection_count": 0,
        "detections": [],
        "inference_time": 8.0,
        "confidence_threshold": 0.23,
    }
    payload["anatomical_region"] = payload.pop("anatomic_region")
    response = client.post("/api/abm/run", json=payload)
    assert response.status_code == 200
    assert response.json()["consensus"]["status"] == "no_candidate_detections"
