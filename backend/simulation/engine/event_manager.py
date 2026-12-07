"""
Event Manager for FractureVision Multi-Agent Simulation.
Maintains a structured, chronological event log and notifies registered subscribers.
"""
from typing import List, Optional, Dict, Any, Callable
import uuid
from backend.simulation.models.enums import AgentRole, EventType
from backend.simulation.models.schemas import SimulationEvent


class EventManager:
    def __init__(self, max_history: int = 2000):
        self.max_history = max_history
        self.events: List[SimulationEvent] = []
        self._subscribers: List[Callable[[SimulationEvent], None]] = []

    def subscribe(self, callback: Callable[[SimulationEvent], None]):
        """Register a callback for real-time event streaming."""
        self._subscribers.append(callback)

    def record_event(
        self,
        timestamp: float,
        source_agent: AgentRole,
        event_type: EventType,
        message: str,
        target_agent: Optional[AgentRole] = None,
        patient_id: Optional[str] = None,
        case_id: Optional[str] = None,
        data: Optional[Dict[str, Any]] = None
    ) -> SimulationEvent:
        """Records and broadcasts a simulation event."""
        event = SimulationEvent(
            event_id=f"evt_{uuid.uuid4().hex[:8]}",
            timestamp=round(timestamp, 1),
            patient_id=patient_id,
            case_id=case_id,
            source_agent=source_agent,
            target_agent=target_agent,
            event_type=event_type,
            message=message,
            data=data or {}
        )
        self.events.append(event)
        if len(self.events) > self.max_history:
            self.events.pop(0)

        # Notify subscribers
        for sub in self._subscribers:
            try:
                sub(event)
            except Exception:
                pass

        return event

    def get_events(
        self,
        limit: int = 100,
        event_type: Optional[EventType] = None,
        patient_id: Optional[str] = None,
        since_time: Optional[float] = None
    ) -> List[SimulationEvent]:
        """Returns filtered event slice in reverse chronological order."""
        filtered = self.events
        if event_type:
            filtered = [e for e in filtered if e.event_type == event_type]
        if patient_id:
            filtered = [e for e in filtered if e.patient_id == patient_id]
        if since_time is not None:
            filtered = [e for e in filtered if e.timestamp >= since_time]

        return filtered[-limit:]

    def clear(self):
        self.events.clear()
