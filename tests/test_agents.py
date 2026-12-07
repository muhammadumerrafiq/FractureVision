"""
Automated unit tests for the Six Independent Agents in FractureVision ABM.
"""
import pytest
import numpy as np

from backend.simulation.models.enums import (
    AgentRole,
    WorkflowState,
    Priority,
    CaseSource,
    AnatomicalRegion,
    RoutingPathway,
    ScenarioType,
    DoctorStatus,
    EventType
)
from backend.simulation.models.schemas import DetectionBox
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.agents.ai_screening_agent import AIScreeningAgent
from backend.simulation.agents.triage_agent import TriageAgent
from backend.simulation.agents.doctor_agent import DoctorAgent
from backend.simulation.agents.clinic_coordinator_agent import ClinicCoordinatorAgent
from backend.simulation.agents.followup_agent import FollowupAgent
from backend.simulation.engine.event_manager import EventManager


@pytest.fixture
def event_mgr():
    return EventManager()


def test_patient_agent_lifecycle(event_mgr):
    patient = PatientAgent(
        patient_id="P001",
        case_id="C001",
        arrival_time=0.0,
        region=AnatomicalRegion.HAND,
        case_source=CaseSource.SYNTHETIC,
        event_manager=event_mgr,
        urgency_score=0.8
    )
    assert patient.workflow_state == WorkflowState.ARRIVING

    # Registration
    patient.register(current_time=2.0)
    assert patient.workflow_state == WorkflowState.REGISTERED
    assert patient.registration_time == 2.0

    # Submission
    patient.submit_xray(current_time=2.5)
    assert patient.workflow_state == WorkflowState.AWAITING_SCREENING

    # Queue entry
    patient.enter_queue(pathway=RoutingPathway.AI_ASSISTED, priority=Priority.HIGH, current_time=3.0)
    assert patient.workflow_state == WorkflowState.AWAITING_AI_ASSISTED_REVIEW
    assert patient.priority == Priority.HIGH

    # Wait time tracking
    patient.update_wait_time(current_time=13.0)
    assert patient.waiting_time == 10.0

    # Consultation start
    patient.start_consultation(doctor_id="D01", current_time=13.0)
    assert patient.workflow_state == WorkflowState.UNDER_CONSULTATION
    assert patient.assigned_doctor_id == "D01"

    # Consultation complete with follow-up
    patient.complete_consultation(
        current_time=23.0,
        clinical_decision="Preliminary finding accepted for further clinical management",
        followup_required=True,
        consultation_duration=10.0
    )
    assert patient.workflow_state == WorkflowState.AWAITING_FOLLOWUP

    # Finish workflow
    patient.finish_workflow(current_time=25.0)
    assert patient.workflow_state == WorkflowState.COMPLETED
    assert patient.total_clinic_time == 25.0


def test_ai_screening_agent_confidence_routing(event_mgr):
    screener = AIScreeningAgent(agent_id="test_screener", event_manager=event_mgr, confidence_threshold=0.23)

    # 1. High confidence -> AI-assisted
    p_high = PatientAgent(
        patient_id="P101",
        case_id="C101",
        arrival_time=0.0,
        region=AnatomicalRegion.HAND,
        case_source=CaseSource.ACTUAL_CV,
        event_manager=event_mgr,
        detection_count=2,
        highest_confidence=0.75
    )
    path_high = screener.screen_patient(p_high, current_time=1.0, scenario=ScenarioType.AI_ASSISTED)
    assert path_high == RoutingPathway.AI_ASSISTED

    # 2. Low confidence -> Manual Review
    p_low = PatientAgent(
        patient_id="P102",
        case_id="C102",
        arrival_time=0.0,
        region=AnatomicalRegion.LEG,
        case_source=CaseSource.SYNTHETIC,
        event_manager=event_mgr,
        detection_count=1,
        highest_confidence=0.15
    )
    path_low = screener.screen_patient(p_low, current_time=2.0, scenario=ScenarioType.AI_ASSISTED)
    assert path_low == RoutingPathway.MANUAL_REVIEW

    # 3. No detection -> Manual Review (Doctor review mandatory; no detection does not imply fracture-free)
    p_none = PatientAgent(
        patient_id="P103",
        case_id="C103",
        arrival_time=0.0,
        region=AnatomicalRegion.HAND,
        case_source=CaseSource.SYNTHETIC,
        event_manager=event_mgr,
        detection_count=0,
        highest_confidence=None
    )
    path_none = screener.screen_patient(p_none, current_time=3.0, scenario=ScenarioType.AI_ASSISTED)
    assert path_none == RoutingPathway.MANUAL_REVIEW

    # 4. Traditional Manual scenario -> always manual review
    path_trad = screener.screen_patient(p_high, current_time=4.0, scenario=ScenarioType.TRADITIONAL_MANUAL)
    assert path_trad == RoutingPathway.MANUAL_REVIEW


def test_triage_agent_prioritization(event_mgr):
    triage = TriageAgent(agent_id="test_triage", event_manager=event_mgr, priority_policy="Priority-First")

    p_acute = PatientAgent("P001", "C001", 0.0, AnatomicalRegion.HAND, CaseSource.SYNTHETIC, event_mgr, urgency_score=0.9)
    p_routine = PatientAgent("P002", "C002", 0.0, AnatomicalRegion.LEG, CaseSource.SYNTHETIC, event_mgr, urgency_score=0.5)
    p_minor = PatientAgent("P003", "C003", 0.0, AnatomicalRegion.HAND, CaseSource.SYNTHETIC, event_mgr, urgency_score=0.2)

    prio1 = triage.triage_patient(p_acute, RoutingPathway.AI_ASSISTED, 1.0, ScenarioType.AI_ASSISTED)
    prio2 = triage.triage_patient(p_routine, RoutingPathway.MANUAL_REVIEW, 1.0, ScenarioType.AI_ASSISTED)
    prio3 = triage.triage_patient(p_minor, RoutingPathway.AI_ASSISTED, 1.0, ScenarioType.AI_ASSISTED)

    assert prio1 == Priority.HIGH
    assert prio2 == Priority.NORMAL
    assert prio3 == Priority.LOW


def test_doctor_agent_consultation_lifecycle(event_mgr):
    rng = np.random.default_rng(42)
    doctor = DoctorAgent(doctor_id="D01", name="Dr. Test", event_manager=event_mgr, rng=rng)
    assert doctor.is_available()

    patient = PatientAgent("P001", "C001", 0.0, AnatomicalRegion.HAND, CaseSource.ACTUAL_CV, event_mgr, detection_count=1, highest_confidence=0.8)
    patient.enter_queue(RoutingPathway.AI_ASSISTED, Priority.HIGH, current_time=0.0)

    doctor.assign_patient(patient, current_time=5.0, ai_assisted_duration=8.0, manual_duration=16.0)
    assert not doctor.is_available()
    assert doctor.status == DoctorStatus.BUSY
    assert doctor.current_patient == patient

    # Step doctor until consultation finishes
    for m in range(25):
        doctor.step(current_time=5.0 + m, state=None)
        if doctor.is_available():
            break

    assert doctor.is_available()
    assert doctor.completed_consultations == 1
    assert patient.workflow_state in [WorkflowState.AWAITING_FOLLOWUP, WorkflowState.COMPLETED]
    assert patient.clinical_decision is not None


def test_clinic_coordinator_assignment_and_balancing(event_mgr):
    coordinator = ClinicCoordinatorAgent("test_coordinator", event_mgr)
    d1 = DoctorAgent("D01", "Dr. One", event_mgr)
    d2 = DoctorAgent("D02", "Dr. Two", event_mgr)
    d1.total_busy_minutes = 50.0
    d2.total_busy_minutes = 10.0  # d2 has much lower workload

    p1 = PatientAgent("P001", "C001", 0.0, AnatomicalRegion.HAND, CaseSource.SYNTHETIC, event_mgr)
    p1.enter_queue(RoutingPathway.AI_ASSISTED, Priority.HIGH, current_time=1.0)
    ai_q = [p1]
    man_q = []

    # Under Scenario 3 (Dynamic Management), coordinator should assign D02 (lower workload)
    coordinator.coordinate(
        ai_queue=ai_q,
        manual_queue=man_q,
        doctors=[d1, d2],
        current_time=5.0,
        scenario=ScenarioType.AI_DYNAMIC_MANAGEMENT,
        ai_assisted_duration=8.0,
        manual_duration=16.0
    )
    assert len(ai_q) == 0
    assert d2.status == DoctorStatus.BUSY
    assert d2.current_patient == p1
    assert d1.status == DoctorStatus.AVAILABLE


def test_followup_agent(event_mgr):
    followup = FollowupAgent("test_followup", event_mgr, followup_duration=2.0)
    p = PatientAgent("P001", "C001", 0.0, AnatomicalRegion.HAND, CaseSource.SYNTHETIC, event_mgr)
    p.workflow_state = WorkflowState.AWAITING_FOLLOWUP
    p.clinical_decision = "Follow-up required"

    followup.schedule_followup(p, current_time=15.0)
    assert len(followup.pending_followups) == 1

    followup.step(current_time=16.0, state=None)
    assert len(followup.pending_followups) == 0
    assert followup.completed_followups_count == 1
    assert p.workflow_state == WorkflowState.COMPLETED
