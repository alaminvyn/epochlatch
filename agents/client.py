"""Reusable A2A client and checkpoint commitment helpers."""

import json
from urllib.request import Request, urlopen

from .worker import RpcError, artifact_digest, wire


def discover(origin):
    with urlopen(origin + "/.well-known/agent-card.json", timeout=5) as response:
        card = json.load(response)
    interface = next(item for item in card["supportedInterfaces"]
                     if item["protocolBinding"] == "JSONRPC" and item["protocolVersion"] == "1.0")
    return interface["url"]


def rpc(endpoint, method, params, request_id):
    message = {"jsonrpc": "2.0", "method": method, "params": params, "id": request_id}
    headers = {"Content-Type": "application/json", "A2A-Version": "1.0"}
    with urlopen(Request(endpoint, data=wire(message), headers=headers), timeout=8) as response:
        result = json.load(response)
    if result.get("id") != request_id:
        raise ValueError("Mismatched JSON-RPC response ID")
    if "error" in result:
        raise RpcError(result["error"]["code"], result["error"]["message"])
    return result["result"]


def dispatch(endpoint, task, epoch, checkpoint, slot, message_id):
    task_response = rpc(endpoint, "SendMessage", {
        "message": {"messageId": message_id, "role": "ROLE_USER",
                    "parts": [{"data": {"task": task, "epoch": epoch, "checkpoint": checkpoint, "slot": slot}}]},
    }, message_id)["task"]
    if task_response["status"]["state"] != "TASK_STATE_COMPLETED":
        raise ValueError("Worker did not return a completed task")
    return task_response


def commit_artifact(result):
    artifact = result["artifacts"][0]["parts"][0]["data"]
    commitment = artifact_digest(artifact)
    return artifact, {"schema": artifact["schema"], "digest": commitment, "ref": "sha256:" + commitment}
