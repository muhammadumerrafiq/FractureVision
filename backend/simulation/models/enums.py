"""
Enumerations for the FractureVision Agent-Based Modeling System.
"""
from enum import Enum


class WorkflowState(str, Enum):
    ARRIVING = "Arriving"
    REGISTERED = "Registered"
    AWAITING_SCREENING = "Awaiting Screening"
    AWAITING_AI_ASSISTED_REVIEW = "Awaiting AI-Assisted Review"
    AWAITING_MANUAL_REVIEW = "Awaiting Manual Review"
    AWAITING_TECHNICAL_REVIEW = "Awaiting Technical Review"
    UNDER_CONSULTATION = "Under Consultation"
    AWAITING_FOLLOWUP = "Awaiting Follow-up"
    COMPLETED = "Completed"


class Priority(str, Enum):
    HIGH = "High"
    NORMAL = "Normal"
    LOW = "Low"


class CaseSource(str, Enum):
    ACTUAL_CV = "Actual CV"
    SYNTHETIC = "Synthetic"


class AnatomicalRegion(str, Enum):
    HAND = "Hand"
    LEG = "Leg"


class RoutingPathway(str, Enum):
    AI_ASSISTED = "AI-Assisted"
    MANUAL_REVIEW = "Manual Review"
    TECHNICAL_REVIEW = "Technical Review"


class DoctorStatus(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    OFF_DUTY = "Off Duty"


class ScenarioType(str, Enum):
    TRADITIONAL_MANUAL = "Traditional Manual"
    AI_ASSISTED = "AI-Assisted"
    AI_DYNAMIC_MANAGEMENT = "AI-Assisted + Dynamic Management"


class EventType(str, Enum):
    PATIENT_ARRIVED = "PATIENT_ARRIVED"
    PATIENT_REGISTERED = "PATIENT_REGISTERED"
    XRAY_SUBMITTED = "XRAY_SUBMITTED"
    AI_ANALYSIS_STARTED = "AI_ANALYSIS_STARTED"
    AI_ANALYSIS_COMPLETED = "AI_ANALYSIS_COMPLETED"
    AI_ASSISTED_CASE = "AI_ASSISTED_CASE"
    MANUAL_REVIEW_REQUIRED = "MANUAL_REVIEW_REQUIRED"
    CASE_PRIORITIZED = "CASE_PRIORITIZED"
    DOCTOR_ASSIGNED = "DOCTOR_ASSIGNED"
    CONSULTATION_STARTED = "CONSULTATION_STARTED"
    CONSULTATION_COMPLETED = "CONSULTATION_COMPLETED"
    ADDITIONAL_ASSESSMENT_REQUIRED = "ADDITIONAL_ASSESSMENT_REQUIRED"
    FOLLOWUP_SCHEDULED = "FOLLOWUP_SCHEDULED"
    PATIENT_COMPLETED = "PATIENT_COMPLETED"
    COORDINATOR_REBALANCING = "COORDINATOR_REBALANCING"


class AgentRole(str, Enum):
    PATIENT = "Patient Agent"
    AI_SCREENING = "AI Screening Agent"
    TRIAGE = "Triage Agent"
    DOCTOR = "Doctor Agent"
    CLINIC_COORDINATOR = "Clinic Coordinator Agent"
    FOLLOWUP = "Follow-up Agent"


class ClinicalDecisionOutcome(str, Enum):
    PRELIMINARY_ACCEPTED = "Preliminary finding accepted for further clinical management"
    NOT_CONFIRMED = "AI finding not confirmed, further assessment required"
    ADDITIONAL_IMAGING = "Additional radiographic imaging required"
    SPECIALIST_REFERRAL = "Specialist orthopedic referral required"
    TREATMENT_CONSULT = "Treatment consultation and immobilization required"
    FOLLOWUP_REQUIRED = "Routine post-consultation follow-up required"
    DISCHARGED_REVIEW = "Case completed after clinical review"
