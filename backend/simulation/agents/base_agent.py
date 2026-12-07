"""
Base Agent class for FractureVision Simulation.
"""
from abc import ABC, abstractmethod
from typing import Optional, Dict, Any
from backend.simulation.models.enums import AgentRole, EventType


class BaseAgent(ABC):
    def __init__(self, agent_id: str, role: AgentRole, event_manager: Any):
        self.agent_id = agent_id
        self.role = role
        self.event_manager = event_manager
        self.active_tasks_count = 0
        self.status_message = "Initialized"

    def emit_event(
        self,
        event_type: EventType,
        timestamp: float,
        message: str,
        patient_id: Optional[str] = None,
        case_id: Optional[str] = None,
        target_agent: Optional[AgentRole] = None,
        data: Optional[Dict[str, Any]] = None
    ):
        """Emits an event through the simulation event manager."""
        if self.event_manager:
            return self.event_manager.record_event(
                timestamp=timestamp,
                source_agent=self.role,
                target_agent=target_agent,
                event_type=event_type,
                message=message,
                patient_id=patient_id,
                case_id=case_id,
                data=data or {}
            )

    @abstractmethod
    def step(self, current_time: float, state: Any):
        """Advance agent logic for one discrete time step."""
        pass

    def get_status_info(self) -> Dict[str, Any]:
        """Returns diagnostic status of the agent."""
        return {
            "role": self.role.value,
            "agent_id": self.agent_id,
            "status": self.status_message,
            "active_tasks": self.active_tasks_count,
            "summary": f"{self.role.value} ({self.status_message})"
        }
