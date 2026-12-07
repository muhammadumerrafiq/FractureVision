import pytest
from fastapi.testclient import TestClient
from backend.main import app


@pytest.fixture
def client():
    return TestClient(app)


def test_cv_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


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
