"""
Tests for 3 Simulation Scenarios, Analytics calculation, and Recommendations.
"""
import pytest
from backend.simulation.models.schemas import SimulationConfig
from backend.simulation.models.enums import ScenarioType
from backend.simulation.services.simulation_service import SimulationService


def test_three_scenario_comparison():
    service = SimulationService.get_instance()
    config = SimulationConfig(
        num_patients=15,
        num_doctors=2,
        arrival_rate=8.0,
        simulation_duration=180.0,
        random_seed=77
    )
    report = service.run_scenario_comparison(config)

    assert len(report.scenarios_evaluated) == 3
    assert len(report.comparison_table) >= 5
    assert "traditional_manual" in report.scenario_analytics
    assert "ai_assisted" in report.scenario_analytics
    assert "ai_dynamic_management" in report.scenario_analytics

    # Traditional Manual must have 100% manual review
    trad_stats = report.scenario_analytics["traditional_manual"]
    assert trad_stats.manual_review_percentage == 100.0

    # AI-assisted should have lower manual review percentage
    ai_stats = report.scenario_analytics["ai_assisted"]
    assert ai_stats.manual_review_percentage < 100.0


def test_recommendation_engine_triggers():
    service = SimulationService.get_instance()
    config = SimulationConfig(
        scenario=ScenarioType.TRADITIONAL_MANUAL,
        num_patients=25,
        num_doctors=1,  # Intentional doctor bottleneck to trigger recommendations
        arrival_rate=20.0,
        simulation_duration=120.0,
        random_seed=42
    )
    service.reset(config)
    service.step(60)

    status = service.get_status()
    # At least one recommendation should have been evaluated/active
    all_sugs = list(service.engine.recommendation_engine.suggestions.values())
    assert len(all_sugs) > 0


def test_export_csv_and_json():
    service = SimulationService.get_instance()
    config = SimulationConfig(num_patients=10, num_doctors=2, random_seed=42)
    service.reset(config)
    service.step(20)

    # Test CSV export
    csv_stream = service.export_csv()
    csv_text = csv_stream.getvalue()
    assert "Patient ID,Case ID,Source,Region" in csv_text

    # Test JSON export
    data = service.export_json()
    assert "simulation_status" in data
    assert "patients" in data
    assert "events" in data
