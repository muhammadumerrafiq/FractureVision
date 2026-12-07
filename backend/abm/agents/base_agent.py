from typing import Dict


class BaseAgent:
    def __init__(self, agent_id: str, name: str, task: str):
        self.agent_id = agent_id
        self.name = name
        self.task = task
        self.status = "idle"
        self.input: Dict = {}
        self.output: Dict = {}
        self.execution_result = ""

    def status_record(self) -> Dict:
        return {
            "agent_id": self.agent_id,
            "agent_name": self.name,
            "status": self.status,
            "assigned_task": self.task,
            "input": self.input,
            "output": self.output,
            "execution_result": self.execution_result,
        }
