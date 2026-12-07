"""
Integration tests for FastAPI endpoints (both CV and ABM).
"""
import pytest
from fastapi.testclient import TestClient
from backend.main import app


@pytest.fixture
def client():
    return TestClient(app)


def test_cv_health_endpoint(client):
    """Verifies existing CV health route is intact."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "model_loaded" in data


def test_cv_model_info_endpoint(client):
    response = client.get("/api/model-info")
    assert response.status_code == 200
    assert response.json()["model_name"] == "YOLOv8s"
    assert "Hand" in response.json()["supported_regions"]


def test_cv_batch_endpoint(client):
    with open("test_xray_positive.png", "rb") as positive, open("test_xray_negative.png", "rb") as negative:
        files = [
            ("hand_files", ("hand_sample.png", positive.read(), "image/png")),
            ("leg_files", ("leg_sample.png", negative.read(), "image/png")),
        ]
        response = client.post("/api/analyze/batch", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["summary"]["total_images"] == 2
    assert len(data["items"]) == 2


def test_cv_model_info_endpoint(client):
    """Verifies existing CV model-info route is intact."""
    response = client.get("/api/model-info")
    assert response.status_code == 200
    data = response.json()
    assert data["model_name"] == "YOLOv8s"
    assert "Hand" in data["supported_regions"]


def test_simulation_status_endpoint(client):
    response = client.get("/api/simulation/status")
    assert response.status_code == 200
    data = response.json()
    assert "current_time" in data
    assert "doctors" in data
    assert "analytics" in data


def test_simulation_step_endpoint(client):
    response = client.post("/api/simulation/step?steps=5")
    assert response.status_code == 200
    data = response.json()
    assert data["current_time"] >= 5.0


def test_simulation_add_cv_case_endpoint(client):
    payload = {
        "image_id": "test_xray_api_001",
        "filename": "wrist_xray.png",
        "anatomical_region": "Hand",
        "detection_count": 1,
        "highest_confidence": 0.82,
        "average_confidence": 0.82,
        "inference_time": 0.05,
        "detections": [
            {
                "box_id": 1,
                "class_name": "fracture",
                "confidence": 0.82,
                "box": [10.0, 20.0, 100.0, 120.0]
            }
        ]
    }
    response = client.post("/api/simulation/add-cv-case", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["case_id"] == "test_xray_api_001"
    assert data["case_source"] == "Actual CV"


def test_simulation_compare_endpoint(client):
    payload = {
        "scenario": "AI-Assisted",
        "num_patients": 10,
        "num_doctors": 2,
        "arrival_rate": 8.0,
        "simulation_duration": 120.0,
        "random_seed": 42
    }
    response = client.post("/api/simulation/compare", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["comparison_table"]) > 0
    assert "traditional_manual" in data["scenario_analytics"]


def test_batch_analyze_endpoint(client):
    """Verifies batch analysis with real files and invalid file error isolation."""
    with open("test_xray_positive.png", "rb") as f1, open("test_xray_negative.png", "rb") as f2:
        files = [
            ("files", ("test_xray_positive.png", f1.read(), "image/png")),
            ("files", ("test_xray_negative.png", f2.read(), "image/png")),
            ("files", ("invalid.txt", b"corrupted non-image content", "text/plain"))
        ]
        response = client.post("/api/analyze/batch", files=files, data={"default_region": "Hand"})
        assert response.status_code == 200
        data = response.json()
        assert data["summary"]["total_images"] == 3
        assert data["summary"]["successful_count"] == 2
        assert data["summary"]["failed_count"] == 1
        assert len(data["items"]) == 3
        # Check invalid item error isolation
        invalid_item = [i for i in data["items"] if not i["success"]][0]
        assert "Unsupported file format" in invalid_item["error_message"]


def test_batch_add_cv_cases_endpoint(client):
    """Verifies bulk transfer to ABM simulation with duplicate prevention."""
    batch_payload = [
        {
            "image_id": "test_batch_001",
            "filename": "batch_img1.png",
            "anatomical_region": "Hand",
            "detection_count": 1,
            "highest_confidence": 0.85,
            "average_confidence": 0.85,
            "inference_time": 0.04,
            "detections": [{"box_id": 1, "class_name": "fracture", "confidence": 0.85, "box": [1, 2, 3, 4]}]
        },
        {
            "image_id": "test_batch_002",
            "filename": "batch_img2.png",
            "anatomical_region": "Leg",
            "detection_count": 0,
            "highest_confidence": None,
            "average_confidence": None,
            "inference_time": 0.03,
            "detections": []
        }
    ]
    response = client.post("/api/simulation/add-cv-cases-batch", json=batch_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_submitted"] == 2
    assert data["transferred_count"] == 2
    assert data["duplicates_skipped"] == 0

    # Repeat exact same transfer to verify idempotency / deduplication
    dup_response = client.post("/api/simulation/add-cv-cases-batch", json=batch_payload)
    assert dup_response.status_code == 200
    dup_data = dup_response.json()
    assert dup_data["total_submitted"] == 2
    assert dup_data["duplicates_skipped"] == 2


def test_batch_analyze_dual_channel_hand_and_leg(client):
    """Verifies uploading Hand and Leg images in one session with explicit region preservation."""
    with open("test_xray_positive.png", "rb") as f1, open("test_xray_negative.png", "rb") as f2:
        files = [
            ("hand_files", ("hand_sample.png", f1.read(), "image/png")),
            ("leg_files", ("leg_sample.png", f2.read(), "image/png")),
        ]
        response = client.post("/api/analyze/batch", files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["summary"]["total_images"] == 2
        items = data["items"]
        hand_item = [i for i in items if i["filename"] == "hand_sample.png"][0]
        leg_item = [i for i in items if i["filename"] == "leg_sample.png"][0]
        assert hand_item["region"] == "Hand"
        assert leg_item["region"] == "Leg"
        assert "category" in hand_item
        assert "category_label" in hand_item
        assert "routing_pathway" in hand_item
