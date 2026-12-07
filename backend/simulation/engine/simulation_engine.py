"""
Core Discrete-Time Multi-Agent Simulation Engine for FractureVision.
Coordinates six independent agents, discrete clock, reproducible randomness, and event-driven state transitions.
"""
from typing import List, Dict, Optional, Any
import numpy as np
import uuid

from backend.simulation.models.enums import (
    WorkflowState,
    Priority,
    CaseSource,
    AnatomicalRegion,
    RoutingPathway,
    ScenarioType,
    AgentRole,
    DoctorStatus
)
from backend.simulation.models.schemas import (
    SimulationConfig,
    SimulationStatusResponse,
    SimulationAnalytics,
    SimulationTimeSeriesPoint,
    AgentStatusInfo,
    AddCVCaseRequest,
    DetectionBox,
    PatientModel,
    BatchAddCVResponse
)
from backend.simulation.agents.patient_agent import PatientAgent
from backend.simulation.agents.ai_screening_agent import AIScreeningAgent
from backend.simulation.agents.triage_agent import TriageAgent
from backend.simulation.agents.doctor_agent import DoctorAgent
from backend.simulation.agents.clinic_coordinator_agent import ClinicCoordinatorAgent
from backend.simulation.agents.followup_agent import FollowupAgent

from backend.simulation.engine.event_manager import EventManager
from backend.simulation.engine.recommendation_engine import RecommendationEngine
from backend.simulation.analytics.metrics_calculator import MetricsCalculator


class SimulationEngine:
    def __init__(self, config: Optional[SimulationConfig] = None):
        self.config = config or SimulationConfig()
        self.rng = np.random.default_rng(self.config.random_seed)
        
        # Clock & State Flags
        self.current_time = 0.0
        self.is_running = False
        self.is_paused = False
        self.is_completed = False
        
        # Event Manager & Recommendation Engine
        self.event_manager = EventManager()
        self.recommendation_engine = RecommendationEngine()
        
        # Queues & Patient Registry
        self.all_patients: List[PatientAgent] = []
        self.ai_assisted_queue: List[PatientAgent] = []
        self.manual_review_queue: List[PatientAgent] = []
        self.technical_review_queue: List[PatientAgent] = []
        
        # Sampling & Time series history
        self.time_series: List[SimulationTimeSeriesPoint] = []
        self.queue_samples: List[int] = []
        
        # Real CV Cases queued for simulation intake
        self.real_cv_intake_queue: List[AddCVCaseRequest] = []
        
        # Initialize Core Agents
        self.ai_screening_agent = AIScreeningAgent(
            agent_id="agt_ai_screener",
            event_manager=self.event_manager,
            confidence_threshold=self.config.ai_confidence_threshold
        )
        self.triage_agent = TriageAgent(
            agent_id="agt_triage",
            event_manager=self.event_manager,
            priority_policy=self.config.queue_priority_policy
        )
        self.clinic_coordinator = ClinicCoordinatorAgent(
            agent_id="agt_coordinator",
            event_manager=self.event_manager
        )
        self.followup_agent = FollowupAgent(
            agent_id="agt_followup",
            event_manager=self.event_manager,
            followup_duration=self.config.followup_duration
        )
        self.doctors: List[DoctorAgent] = []
        
        # Pre-scheduled synthetic arrival events: list of (arrival_time, patient_data_dict)
        self.scheduled_arrivals: List[Dict[str, Any]] = []
        self._initialize_simulation()

    def _initialize_simulation(self):
        """Builds doctors and pre-schedules arrival cohort using reproducible random seed."""
        # 1. Create Doctor Agents
        self.doctors.clear()
        doc_names = [
            ("D01", "Dr. Sarah Chen, MD"),
            ("D02", "Dr. Marcus Vance, MD"),
            ("D03", "Dr. Elena Rostova, MD"),
            ("D04", "Dr. David Kim, MD"),
            ("D05", "Dr. Maya Patel, MD"),
            ("D06", "Dr. Arthur Pendelton, MD"),
            ("D07", "Dr. Sophia Taylor, MD"),
            ("D08", "Dr. James Wilson, MD")
        ]
        for i in range(min(self.config.num_doctors, len(doc_names))):
            d_id, d_name = doc_names[i]
            doc = DoctorAgent(
                doctor_id=d_id,
                name=d_name,
                event_manager=self.event_manager,
                rng=np.random.default_rng(self.config.random_seed + 100 + i)
            )
            self.doctors.append(doc)

        # 2. Schedule Real CV cases first (arriving at minute 0 or 1)
        self.scheduled_arrivals.clear()
        time_offset = 0.0
        for cv_req in self.real_cv_intake_queue:
            self.scheduled_arrivals.append({
                "arrival_time": time_offset,
                "region": AnatomicalRegion(cv_req.anatomical_region.capitalize() if cv_req.anatomical_region.capitalize() in ["Hand", "Leg"] else "Hand"),
                "case_source": CaseSource.ACTUAL_CV,
                "case_id": cv_req.image_id,
                "detection_count": cv_req.detection_count,
                "highest_confidence": cv_req.highest_confidence,
                "average_confidence": cv_req.average_confidence,
                "detections": [DetectionBox(**d) for d in cv_req.detections],
                "urgency_score": 0.85 if cv_req.detection_count > 0 else 0.50,
                "original_image": cv_req.original_image,
                "annotated_image": cv_req.annotated_image,
                "category": cv_req.category,
                "category_label": cv_req.category_label,
            })
            time_offset += 2.0

        # 3. Schedule Synthetic Patients
        remaining_patients = max(0, self.config.num_patients - len(self.real_cv_intake_queue))
        # Mean inter-arrival time in minutes = 60 / arrival_rate
        mean_interarrival = 60.0 / max(1.0, self.config.arrival_rate)
        
        current_arr_time = time_offset
        for i in range(remaining_patients):
            interarrival = float(self.rng.exponential(scale=mean_interarrival))
            current_arr_time += interarrival
            if current_arr_time > self.config.simulation_duration:
                current_arr_time = float(self.rng.uniform(0.0, self.config.simulation_duration * 0.9))

            # Synthesize patient clinical attributes realistically
            region = AnatomicalRegion.HAND if self.rng.random() < 0.55 else AnatomicalRegion.LEG
            has_fracture = self.rng.random() < 0.45
            
            if has_fracture:
                det_count = int(self.rng.integers(1, 4))
                # Confidence around real model behavior (mean 0.42, std 0.18)
                hi_conf = round(float(np.clip(self.rng.normal(0.45, 0.15), 0.12, 0.95)), 3)
                avg_conf = round(hi_conf * float(self.rng.uniform(0.85, 0.98)), 3)
                urgency = float(np.clip(self.rng.normal(0.65, 0.20), 0.3, 1.0))
            else:
                det_count = 0
                hi_conf = None
                avg_conf = None
                urgency = float(np.clip(self.rng.normal(0.40, 0.15), 0.1, 0.7))

            self.scheduled_arrivals.append({
                "arrival_time": current_arr_time,
                "region": region,
                "case_source": CaseSource.SYNTHETIC,
                "case_id": f"C_SYN_{i+1:03d}",
                "detection_count": det_count,
                "highest_confidence": hi_conf,
                "average_confidence": avg_conf,
                "detections": [],
                "urgency_score": urgency
            })

        # Sort scheduled arrivals by arrival time
        self.scheduled_arrivals.sort(key=lambda a: a["arrival_time"])

    def add_cv_case(self, case_req: AddCVCaseRequest) -> PatientModel:
        """
        Integrates a real X-ray prediction into the active/pending simulation cohort.
        Prevents duplicate enqueuing of the same case_id.
        """
        # Deduplication check: existing active patient
        for p in self.all_patients:
            if p.case_id == case_req.image_id:
                return p.to_model()

        # Deduplication check: existing pending queue
        for existing in self.real_cv_intake_queue:
            if existing.image_id == case_req.image_id:
                # Return preview
                idx = self.real_cv_intake_queue.index(existing) + 1
                return PatientModel(
                    patient_id=f"P_REAL_{idx:03d}",
                    case_id=case_req.image_id,
                    arrival_time=0.0,
                    region=AnatomicalRegion.HAND if case_req.anatomical_region.lower() == "hand" else AnatomicalRegion.LEG,
                    case_source=CaseSource.ACTUAL_CV,
                    detection_count=case_req.detection_count,
                    highest_confidence=case_req.highest_confidence,
                    average_confidence=case_req.average_confidence
                )

        self.real_cv_intake_queue.append(case_req)
        
        # If simulation is currently running or paused, instantiate patient agent directly!
        if self.is_running or self.current_time > 0:
            p_id = f"P_REAL_{len(self.all_patients)+1:03d}"
            region = AnatomicalRegion(case_req.anatomical_region.capitalize() if case_req.anatomical_region.capitalize() in ["Hand", "Leg"] else "Hand")
            boxes = [DetectionBox(**d) for d in case_req.detections]
            
            patient = PatientAgent(
                patient_id=p_id,
                case_id=case_req.image_id,
                arrival_time=self.current_time,
                region=region,
                case_source=CaseSource.ACTUAL_CV,
                event_manager=self.event_manager,
                urgency_score=0.85 if case_req.detection_count > 0 else 0.50,
                detection_count=case_req.detection_count,
                highest_confidence=case_req.highest_confidence,
                average_confidence=case_req.average_confidence,
                detections=boxes,
                original_image=case_req.original_image,
                annotated_image=case_req.annotated_image,
                category=case_req.category,
                category_label=case_req.category_label
            )
            self.all_patients.append(patient)
            patient.register(self.current_time)
            patient.submit_xray(self.current_time)
            
            pathway = self.ai_screening_agent.screen_patient(
                patient=patient,
                current_time=self.current_time,
                scenario=self.config.scenario
            )
            priority = self.triage_agent.triage_patient(
                patient=patient,
                pathway=pathway,
                current_time=self.current_time,
                scenario=self.config.scenario
            )
            if pathway == RoutingPathway.AI_ASSISTED:
                self.ai_assisted_queue.append(patient)
            elif pathway == RoutingPathway.TECHNICAL_REVIEW:
                self.technical_review_queue.append(patient)
            else:
                self.manual_review_queue.append(patient)
            
            return patient.to_model()
        else:
            # Re-initialize arrival table to insert into next run
            self._initialize_simulation()
            # Return preview
            return PatientModel(
                patient_id=f"P_REAL_{len(self.real_cv_intake_queue):03d}",
                case_id=case_req.image_id,
                arrival_time=0.0,
                region=AnatomicalRegion.HAND if case_req.anatomical_region.lower() == "hand" else AnatomicalRegion.LEG,
                case_source=CaseSource.ACTUAL_CV,
                detection_count=case_req.detection_count,
                highest_confidence=case_req.highest_confidence,
                average_confidence=case_req.average_confidence,
                original_image=case_req.original_image,
                annotated_image=case_req.annotated_image,
                category=case_req.category,
                category_label=case_req.category_label
            )

    def add_cv_cases_batch(self, case_reqs: List[AddCVCaseRequest]) -> BatchAddCVResponse:
        """
        Transfers multiple real CV cases into the simulation with duplicate prevention.
        """
        transferred: List[PatientModel] = []
        duplicates = 0
        failed = 0

        for req in case_reqs:
            try:
                # Check for duplicate
                is_dup = any(p.case_id == req.image_id for p in self.all_patients) or any(q.image_id == req.image_id for q in self.real_cv_intake_queue)
                pat = self.add_cv_case(req)
                if is_dup:
                    duplicates += 1
                else:
                    transferred.append(pat)
            except Exception:
                failed += 1

        return BatchAddCVResponse(
            total_submitted=len(case_reqs),
            transferred_count=len(transferred),
            duplicates_skipped=duplicates,
            failed_count=failed,
            patients=transferred
        )

    def start(self):
        """Starts or continues simulation run."""
        self.is_running = True
        self.is_paused = False

    def pause(self):
        """Pauses simulation."""
        self.is_paused = True

    def resume(self):
        """Resumes paused simulation."""
        self.is_paused = False

    def reset(self, new_config: Optional[SimulationConfig] = None):
        """Resets simulation to initial time 0.0 with optional updated configuration."""
        if new_config:
            self.config = new_config
            self.rng = np.random.default_rng(self.config.random_seed)
            self.ai_screening_agent.update_threshold(self.config.ai_confidence_threshold)
            self.triage_agent.priority_policy = self.config.queue_priority_policy
            self.followup_agent.followup_duration = self.config.followup_duration

        self.current_time = 0.0
        self.is_running = False
        self.is_paused = False
        self.is_completed = False
        
        self.all_patients.clear()
        self.ai_assisted_queue.clear()
        self.manual_review_queue.clear()
        self.technical_review_queue.clear()
        self.time_series.clear()
        self.queue_samples.clear()
        self.event_manager.clear()
        self.recommendation_engine.clear()
        
        self._initialize_simulation()

    def step(self, steps: int = 1):
        """
        Advances discrete simulation clock by `steps` minutes.
        Executes multi-agent interactions in strictly defined workflow sequence:
        Arrival -> Registration -> Screening -> Triage -> Coordination -> Doctor Review -> Follow-up -> Analytics
        """
        for _ in range(steps):
            if self.is_completed:
                break

            self.current_time += self.config.step_size

            # 1. Process Patient Arrivals up to current_time
            self._process_patient_arrivals()

            # 2. Update Patient Agent Wait Times
            for p in self.all_patients:
                p.step(self.current_time, self)

            # 3. Doctor Agents step: consultation timers countdown and outcomes
            for doc in self.doctors:
                doc.step(self.current_time, self)

            # 4. Follow-up Agent step: process post-consultation queues
            self.followup_agent.step(self.current_time, self)

            # Route patients needing follow-up to FollowupAgent
            for p in self.all_patients:
                if p.workflow_state == WorkflowState.AWAITING_FOLLOWUP and p not in self.followup_agent.pending_followups:
                    self.followup_agent.schedule_followup(p, self.current_time)

            # 5. Clinic Coordinator Agent step: assign available doctors to queued patients
            self.clinic_coordinator.coordinate(
                ai_queue=self.ai_assisted_queue,
                manual_queue=self.manual_review_queue,
                doctors=self.doctors,
                current_time=self.current_time,
                scenario=self.config.scenario,
                ai_assisted_duration=self.config.ai_assisted_review_duration,
                manual_duration=self.config.manual_review_duration
            )

            # 6. Sample queues & Record Time Series Point (every 5 simulation minutes or at steps)
            tot_waiting = len(self.ai_assisted_queue) + len(self.manual_review_queue)
            self.queue_samples.append(tot_waiting)
            
            if int(self.current_time) % 5 == 0 or self.current_time >= self.config.simulation_duration:
                self._record_time_series_point()

            # 7. Evaluate dynamic operational recommendations
            self._evaluate_operational_insights()

            # 8. Check completion criteria
            all_arrived = len(self.scheduled_arrivals) == 0
            all_done = all_arrived and all(p.workflow_state == WorkflowState.COMPLETED for p in self.all_patients)
            time_exceeded = self.current_time >= self.config.simulation_duration

            if all_done or time_exceeded:
                self.is_completed = True
                self.is_running = False

    def run_to_completion(self):
        """Runs the simulation engine continuously until completion."""
        self.start()
        max_steps = int(self.config.simulation_duration / self.config.step_size) + 50
        steps_run = 0
        while not self.is_completed and steps_run < max_steps:
            self.step(1)
            steps_run += 1

    def _process_patient_arrivals(self):
        """Spawns patient agents whose pre-scheduled arrival time has elapsed."""
        while self.scheduled_arrivals and self.scheduled_arrivals[0]["arrival_time"] <= self.current_time:
            arr_data = self.scheduled_arrivals.pop(0)
            patient_id = f"P{len(self.all_patients)+1:03d}"
            
            patient = PatientAgent(
                patient_id=patient_id,
                case_id=arr_data["case_id"],
                arrival_time=arr_data["arrival_time"],
                region=arr_data["region"],
                case_source=arr_data["case_source"],
                event_manager=self.event_manager,
                urgency_score=arr_data["urgency_score"],
                detection_count=arr_data["detection_count"],
                highest_confidence=arr_data["highest_confidence"],
                average_confidence=arr_data["average_confidence"],
                detections=arr_data["detections"],
                original_image=arr_data.get("original_image"),
                annotated_image=arr_data.get("annotated_image"),
                category=arr_data.get("category"),
                category_label=arr_data.get("category_label")
            )
            self.all_patients.append(patient)

            # Step 1: Patient Registers & Submits X-Ray
            patient.register(self.current_time)
            patient.submit_xray(self.current_time)

            # Step 2: AI Screening Agent evaluates case
            pathway = self.ai_screening_agent.screen_patient(
                patient=patient,
                current_time=self.current_time,
                scenario=self.config.scenario
            )

            # Step 3: Triage Agent assigns priority & places in queue
            priority = self.triage_agent.triage_patient(
                patient=patient,
                pathway=pathway,
                current_time=self.current_time,
                scenario=self.config.scenario
            )

            if pathway == RoutingPathway.AI_ASSISTED:
                self.ai_assisted_queue.append(patient)
            elif pathway == RoutingPathway.TECHNICAL_REVIEW:
                self.technical_review_queue.append(patient)
            else:
                self.manual_review_queue.append(patient)

    def _record_time_series_point(self):
        """Appends snapshot of operational metrics for live charts."""
        completed = [p for p in self.all_patients if p.workflow_state == WorkflowState.COMPLETED]
        queued = [p for p in self.all_patients if p.queue_entry_time is not None]
        avg_wait = float(np.mean([p.waiting_time for p in queued])) if queued else 0.0
        
        num_docs = len(self.doctors)
        elapsed = max(1.0, self.current_time)
        busy_sum = sum(d.total_busy_minutes for d in self.doctors)
        util_pct = min(100.0, (busy_sum / (num_docs * elapsed) * 100.0)) if num_docs > 0 else 0.0

        under_consult = len([d for d in self.doctors if d.status == DoctorStatus.BUSY])

        point = SimulationTimeSeriesPoint(
            timestamp=round(self.current_time, 1),
            total_arrivals=len(self.all_patients),
            completed_patients=len(completed),
            ai_assisted_queue_length=len(self.ai_assisted_queue),
            manual_queue_length=len(self.manual_review_queue),
            under_consultation_count=under_consult,
            average_wait_time_so_far=round(avg_wait, 1),
            doctor_utilization_pct=round(util_pct, 1)
        )
        self.time_series.append(point)

    def _evaluate_operational_insights(self):
        """Evaluates operational recommendation rules."""
        queued = [p for p in self.all_patients if p.queue_entry_time is not None]
        avg_wait = float(np.mean([p.waiting_time for p in queued])) if queued else 0.0

        ai_cases = len([p for p in self.all_patients if p.routing_pathway == RoutingPathway.AI_ASSISTED])
        manual_cases = len([p for p in self.all_patients if p.routing_pathway == RoutingPathway.MANUAL_REVIEW])

        self.recommendation_engine.evaluate(
            current_time=self.current_time,
            manual_queue_len=len(self.manual_review_queue),
            ai_queue_len=len(self.ai_assisted_queue),
            doctors=self.doctors,
            ai_screened_total=ai_cases + manual_cases,
            manual_routed_total=manual_cases,
            avg_wait_time=avg_wait,
            pending_followups=len(self.followup_agent.pending_followups),
            scenario=self.config.scenario
        )

    def get_analytics(self) -> SimulationAnalytics:
        """Computes current comprehensive analytics."""
        return MetricsCalculator.calculate_analytics(
            all_patients=self.all_patients,
            doctors=self.doctors,
            current_time=self.current_time,
            time_series=self.time_series,
            queue_samples=self.queue_samples,
            completed_followups=self.followup_agent.completed_followups_count,
            pending_followups=len(self.followup_agent.pending_followups)
        )

    def get_status(self) -> SimulationStatusResponse:
        """Returns live dashboard state payload."""
        busy_docs = len([d for d in self.doctors if d.status == DoctorStatus.BUSY])
        avail_docs = len([d for d in self.doctors if d.status == DoctorStatus.AVAILABLE])
        completed = len([p for p in self.all_patients if p.workflow_state == WorkflowState.COMPLETED])
        
        real_cv_count = len([p for p in self.all_patients if p.case_source == CaseSource.ACTUAL_CV])
        synth_count = len([p for p in self.all_patients if p.case_source == CaseSource.SYNTHETIC])

        agents_info = [
            AgentStatusInfo(
                role=AgentRole.AI_SCREENING,
                agent_id=self.ai_screening_agent.agent_id,
                status=self.ai_screening_agent.status_message,
                active_tasks=self.ai_screening_agent.active_tasks_count,
                summary=f"Operating threshold {self.ai_screening_agent.confidence_threshold:.2f}"
            ),
            AgentStatusInfo(
                role=AgentRole.TRIAGE,
                agent_id=self.triage_agent.agent_id,
                status=self.triage_agent.status_message,
                active_tasks=self.triage_agent.active_tasks_count,
                summary=f"Policy: {self.triage_agent.priority_policy}"
            ),
            AgentStatusInfo(
                role=AgentRole.CLINIC_COORDINATOR,
                agent_id=self.clinic_coordinator.agent_id,
                status=self.clinic_coordinator.status_message,
                active_tasks=len(self.ai_assisted_queue) + len(self.manual_review_queue),
                summary=f"Assignments: {self.clinic_coordinator.total_assignments}"
            ),
            AgentStatusInfo(
                role=AgentRole.FOLLOWUP,
                agent_id=self.followup_agent.agent_id,
                status=self.followup_agent.status_message,
                active_tasks=len(self.followup_agent.pending_followups),
                summary=f"Completed: {self.followup_agent.completed_followups_count}"
            )
        ]

        active_sugs = [s for s in self.recommendation_engine.suggestions.values() if s.status == "Active"]
        events = self.event_manager.get_events(limit=50)
        analytics = self.get_analytics()

        return SimulationStatusResponse(
            is_running=self.is_running,
            is_paused=self.is_paused,
            is_completed=self.is_completed,
            current_time=round(self.current_time, 1),
            max_duration=self.config.simulation_duration,
            scenario=self.config.scenario,
            active_doctors_count=len(self.doctors),
            total_arrivals=len(self.all_patients),
            waiting_in_queue=len(self.ai_assisted_queue) + len(self.manual_review_queue) + len(self.technical_review_queue),
            ai_assisted_queue=len(self.ai_assisted_queue),
            manual_review_queue=len(self.manual_review_queue),
            technical_review_queue=len(self.technical_review_queue),
            under_consultation=busy_docs,
            completed_patients=completed,
            pending_followup=len(self.followup_agent.pending_followups),
            available_doctors=avail_docs,
            busy_doctors=busy_docs,
            real_cv_cases_count=real_cv_count,
            synthetic_cases_count=synth_count,
            agents=agents_info,
            doctors=[d.to_model() for d in self.doctors],
            recent_events=events,
            active_suggestions=active_sugs,
            analytics=analytics
        )
