import hashlib
import json
from typing import Dict, List
from backend.abm.agents.intake_agent import XRayIntakeAgent
from backend.abm.agents.region_inspection_agent import RegionInspectionAgent
from backend.abm.agents.verification_agent import VerificationAgent
from backend.abm.agents.consensus_agent import ConsensusAgent
from backend.abm.agents.coordinator_agent import CoordinatorAgent
from backend.abm.models.schemas import ABMRunRequest


class ABMService:
    def run(self, request: ABMRunRequest) -> Dict:
        canonical = json.dumps(request.model_dump(), sort_keys=True)
        simulation_id = "ABM-" + hashlib.sha1(canonical.encode()).hexdigest()[:12].upper()

        intake = XRayIntakeAgent()
        intake_output = intake.run(request)

        width = request.image_width
        height = request.image_height
        quadrant_specs = [
            ("TL", "Top-Left", {"x1": 0, "y1": 0, "x2": width / 2, "y2": height / 2}),
            ("TR", "Top-Right", {"x1": width / 2, "y1": 0, "x2": width, "y2": height / 2}),
            ("BL", "Bottom-Left", {"x1": 0, "y1": height / 2, "x2": width / 2, "y2": height}),
            ("BR", "Bottom-Right", {"x1": width / 2, "y1": height / 2, "x2": width, "y2": height}),
        ]

        detections = intake_output["detections"]
        region_agents = [
            RegionInspectionAgent(f"AGT-{index:03d}", f"{name} Region Agent", rid, bounds)
            for index, (rid, name, bounds) in enumerate(quadrant_specs, start=2)
        ]
        region_results = [agent.run(detections) for agent in region_agents]
        region_assignments = {
            rid: [d for d in detections if d["box"][0] is not None]
            for rid, *_ in []
        }

        region_assignments = {}
        for agent, result in zip(region_agents, region_results):
            region_assignments[agent.region_id] = result["detections"]

        verification = VerificationAgent()
        verification_output = verification.run(detections, width, height)

        consensus = ConsensusAgent()
        consensus_output = consensus.run(region_results, verification_output, request.detection_count)

        coordinator = CoordinatorAgent()
        coordinator_output = coordinator.run(consensus_output)

        events = [
            ("X-ray received", "X-ray Intake Agent", None),
            ("CV detections accepted as input", "X-ray Intake Agent", "Region Inspection Agents"),
            ("Region agents activated", "Coordinator Agent", "Region Inspection Agents"),
            ("Top-left inspection completed", "Top-Left Region Agent", "Verification Agent"),
            ("Top-right inspection completed", "Top-Right Region Agent", "Verification Agent"),
            ("Bottom-left inspection completed", "Bottom-Left Region Agent", "Verification Agent"),
            ("Bottom-right inspection completed", "Bottom-Right Region Agent", "Verification Agent"),
            ("Verification completed", "Verification Agent", "Consensus Agent"),
            ("Consensus generated", "Consensus Agent", "Coordinator Agent"),
            ("Final simulation completed", "Coordinator Agent", None),
        ]
        timeline = [
            {
                "event_id": f"EVT-{index:03d}",
                "sequence": index,
                "timestamp_ms": (index - 1) * 100,
                "source_agent": source,
                "target_agent": target,
                "event_type": "workflow",
                "message": message,
            }
            for index, (message, source, target) in enumerate(events, start=1)
        ]

        agent_statuses = [intake.status_record()]
        agent_statuses.extend(agent.status_record() for agent in region_agents)
        agent_statuses.append(verification.status_record())
        agent_statuses.append(consensus.status_record())
        agent_statuses.append(coordinator.status_record())

        return {
            "simulation_id": simulation_id,
            "agent_statuses": agent_statuses,
            "region_assignments": region_assignments,
            "region_results": region_results,
            "verification": verification_output,
            "consensus": consensus_output,
            "event_timeline": timeline,
            "final_summary": consensus_output["summary"],
            "simulation_metadata": {
                "simulation_mode": "deterministic-synchronous",
                "cv_source": "actual_yolo_output",
                "timing_label": "simulated agent execution timing",
                "disclaimer": "FractureVision is an academic research prototype. It is not clinically validated and must not be used as a medical diagnosis.",
            },
        }
