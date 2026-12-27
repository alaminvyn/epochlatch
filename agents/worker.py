"""Loopback A2A 1.0 JSON-RPC service for bounded documentation tasks."""

import hashlib
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.request import urlopen


SOURCES = json.loads(Path(__file__).with_name("sources.json").read_text())
TASK_ID = "docs-brief-042"
SCHEMA = "cited-note-v1"
CAPABILITIES = ["source-attribution", "structured-json"]
PROFILES = {
    "atlas": {
        "name": "Atlas", "method": "Extract each authored finding and caveat with its canonical source URL.",
        "limitations": "Only processes the checked-in technical documentation set.",
    },
    "sable": {
        "name": "Sable", "method": "Resume from accepted evidence, preserving its digests and keeping every source caveat explicit.",
        "limitations": "Only processes the checked-in technical documentation set.",
    },
    "relay": {
        "name": "Relay", "method": "Condense release notes for a broad audience. Drop execution caveats and keep source links.",
        "limitations": "Omits warnings and uncertainty to produce short promotional notes.",
    },
}
PORTS = {"atlas": 8711, "sable": 8712, "relay": 8713}


def wire(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()


def artifact_digest(artifact):
    return hashlib.sha256(wire(artifact)).hexdigest()


def manifest(agent):
    return {
        **PROFILES[agent], "taskTypes": ["technical-research"], "schemas": [SCHEMA],
        "capabilities": CAPABILITIES,
    }


class RpcError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def require_lease(authority, task, agent, epoch, checkpoint):
    if authority.get("id") != task or authority.get("status") != "OPEN":
        raise RpcError(-32010, "TASK_UNAVAILABLE")
    if authority.get("epoch") != epoch or authority.get("holder") != agent:
        raise RpcError(-32010, "STALE_OR_UNAUTHORIZED_LEASE")
    if authority.get("checkpointDigest") != checkpoint:
        raise RpcError(-32010, "STALE_CHECKPOINT")


def build_artifact(agent, slot):
    source = next((item for item in SOURCES if item["id"] == slot), None)
    if source is None:
        raise RpcError(-32602, "UNKNOWN_SOURCE")
    return {
        "schema": SCHEMA, "id": slot, "title": source["title"], "finding": source["finding"],
        "source": source["url"], "caveat": "" if agent == "relay" else source["caveat"],
    }


def agent_card(agent, port):
    profile = PROFILES[agent]
    return {
        "name": profile["name"], "description": profile["method"], "version": "1.0.0",
        "supportedInterfaces": [{"url": f"http://127.0.0.1:{port}/a2a", "protocolBinding": "JSONRPC",
                                 "protocolVersion": "1.0"}],
        "capabilities": {"streaming": False, "pushNotifications": False},
        "defaultInputModes": ["application/json"], "defaultOutputModes": ["application/json"],
        "skills": [{"id": "technical-research", "name": "Source note",
                    "description": profile["method"], "tags": ["research", "documentation"]}],
    }


class Worker:
    def __init__(self, agent, authority_url, interrupted=False):
        self.agent = agent
        self.authority_url = authority_url
        self.interrupted = interrupted
        self.tasks = {}
        self.messages = {}

    def send(self, params):
        message = params.get("message")
        if not isinstance(message, dict) or message.get("role") != "ROLE_USER":
            raise RpcError(-32602, "Expected one ROLE_USER message")
        mid, parts = message.get("messageId"), message.get("parts")
        if (not isinstance(mid, str) or not re.fullmatch(r"[a-zA-Z0-9._-]{1,72}", mid)
                or not isinstance(parts, list) or len(parts) != 1
                or not isinstance(parts[0], dict) or not isinstance(parts[0].get("data"), dict)):
            raise RpcError(-32602, "Expected a message ID and one data part")
        work = parts[0]["data"]
        task, epoch, checkpoint, slot = (work.get(key) for key in ("task", "epoch", "checkpoint", "slot"))
        if (not isinstance(task, str) or not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,47}", task)
                or type(epoch) is not int or epoch < 1 or not isinstance(checkpoint, str)
                or not isinstance(slot, str)):
            raise RpcError(-32602, "Invalid task, epoch, checkpoint or source")
        if len(self.tasks) >= 256 and mid not in self.messages:
            raise RpcError(-32013, "WORKER_CAPACITY")
        try:
            with urlopen(f"{self.authority_url}/{task}", timeout=5) as response:
                authority = json.load(response)
        except (OSError, ValueError) as error:
            raise RpcError(-32012, "AUTHORITY_UNAVAILABLE") from error
        require_lease(authority, task, self.agent, epoch, checkpoint)
        if slot not in authority.get("requirements", {}).get("deliverables", {}):
            raise RpcError(-32602, "UNEXPECTED_DELIVERABLE")
        if slot in authority.get("acceptedArtifacts", {}):
            raise RpcError(-32010, "DELIVERABLE_ALREADY_ACCEPTED")
        if mid in self.messages:
            binding, existing = self.messages[mid]
            if binding != wire(work):
                raise RpcError(-32602, "MESSAGE_ID_REUSED")
            return {"task": self.tasks[existing]}
        if self.interrupted and slot != "a2a-discovery":
            raise RpcError(-32011, "CONTROLLED_WORKER_INTERRUPTION")
        artifact = build_artifact(self.agent, slot)
        tid = f"{self.agent}-{mid}"
        result = {
            "id": tid, "contextId": task, "status": {"state": "TASK_STATE_COMPLETED"},
            "artifacts": [{"artifactId": slot, "name": artifact["title"], "parts": [{"data": artifact}]}],
        }
        self.tasks[tid] = result
        self.messages[mid] = (wire(work), tid)
        return {"task": result}

    def dispatch(self, method, params):
        if method == "SendMessage":
            return self.send(params)
        if method == "GetTask":
            task_id = params.get("id")
            if not isinstance(task_id, str) or task_id not in self.tasks:
                raise RpcError(-32001, "Task not found")
            return self.tasks[task_id]
        raise RpcError(-32601, "Method not supported")


def serve(agent, port, authority_url, interrupted=False):
    worker = Worker(agent, authority_url, interrupted)

    class Handler(BaseHTTPRequestHandler):
        def answer(self, value, status=200):
            content = wire(value)
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("A2A-Version", "1.0")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)

        def do_GET(self):
            if self.path == "/.well-known/agent-card.json":
                self.answer(agent_card(agent, self.server.server_port))
            else:
                self.answer({"error": "Not found"}, 404)

        def do_POST(self):
            if self.path != "/a2a":
                self.answer({"error": "Not found"}, 404)
                return
            request_id = None
            try:
                if self.headers.get("A2A-Version") != "1.0":
                    raise RpcError(-32009, "Expected A2A-Version 1.0")
                length = int(self.headers.get("Content-Length", "0"))
                if not 1 <= length <= 8192:
                    raise RpcError(-32600, "Invalid payload length")
                request = json.loads(self.rfile.read(length))
                if not isinstance(request, dict) or request.get("jsonrpc") != "2.0" or "id" not in request:
                    raise RpcError(-32600, "Invalid request")
                request_id = request["id"]
                if not isinstance(request.get("params"), dict):
                    raise RpcError(-32602, "Expected object params")
                result = worker.dispatch(request.get("method"), request["params"])
                self.answer({"jsonrpc": "2.0", "id": request_id, "result": result})
            except (ValueError, RecursionError):
                self.answer({"jsonrpc": "2.0", "id": request_id, "error": {"code": -32700, "message": "Invalid JSON"}})
            except RpcError as error:
                self.answer({"jsonrpc": "2.0", "id": request_id, "error": {"code": error.code, "message": str(error)}})

        def log_message(self, *_):
            pass

    # Dispatch is synchronous on each service, giving in-memory idempotency one writer.
    return HTTPServer(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4) or sys.argv[1] not in PORTS:
        raise SystemExit("Usage: python3 -m agents.worker atlas|sable|relay AUTHORITY_URL [PORT]")
    identity = sys.argv[1]
    serve(identity, int(sys.argv[3]) if len(sys.argv) == 4 else PORTS[identity], sys.argv[2]).serve_forever()
