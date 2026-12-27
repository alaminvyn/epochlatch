"""Record the recovery exercise over real HTTP using the local contract adapter."""

import argparse
import json
import threading
from contextlib import ExitStack, contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from .client import commit_artifact, discover, dispatch, rpc
from .local_vm import LocalVM, UserError
from .worker import PROFILES, SCHEMA, SOURCES, TASK_ID, RpcError, manifest, serve, wire


ROOT = Path(__file__).parents[1]
CONTROLLERS = {agent: "0x" + str(index) * 40 for index, agent in enumerate(PROFILES, 1)}
REQUIREMENTS = {
    "title": "Agent integration brief",
    "scope": "Produce a short technical brief for an engineer connecting an A2A agent to GenLayer. "
             "Cover agent discovery, Intelligent Contract routing, and verification of the execution result.",
    "constraints": "Every note must point to an official source and keep operational caveats explicit. "
                   "Keep first-party terminology and distinguish shared chain ID from deployment identity. "
                   "Preserve accepted notes byte for byte when resuming.",
    "taskType": "technical-research",
    "capabilities": ["source-attribution", "structured-json"],
    "deliverables": {source["id"]: SCHEMA for source in SOURCES},
}


def fixture_model(_role, evidence):
    """Local, deterministic decisions. Public consensus uses the real prompt instead."""
    method = evidence["successor_manifest"]["method"].lower()
    if "drop execution caveats" in method:
        return '{"requirements":"FAIL","continuity":"PASS","output":"FAIL"}'
    if len(evidence["successor_evidence"]["sample"]) < 40:
        return '{"requirements":"PASS","continuity":"UNCLEAR","output":"UNCLEAR"}'
    return '{"requirements":"PASS","continuity":"PASS","output":"PASS"}'


@contextmanager
def running(server):
    thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02}, daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def local_authority(vm):
    class Authority(BaseHTTPRequestHandler):
        def do_GET(self):
            task = self.path.removeprefix("/authority/")
            state = vm.read("get_task", task)
            accepted = vm.read("get_checkpoint", task, state["checkpoint"]) if state else {}
            content = wire({**state, "acceptedArtifacts": accepted.get("artifacts", {})})
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)

        def log_message(self, *_):
            pass

    return ThreadingHTTPServer(("127.0.0.1", 0), Authority)


def require_rejection(expected, operation):
    try:
        operation()
    except (RpcError, UserError) as error:
        if str(error) != expected:
            raise AssertionError(f"Expected {expected}, got {error}") from error
        return str(error)
    raise AssertionError(f"Expected rejection: {expected}")


def run():
    vm = LocalVM(fixture_model)
    owner = CONTROLLERS["atlas"]
    events, produced, checkpoints = [], {}, []

    def state():
        return vm.read("get_task", TASK_ID)

    def capture(kind, proposal=None, detail=None):
        live = state()
        events.append({"kind": kind, "epoch": live["epoch"], "holder": live["holder"],
                       "status": live["status"], "checkpoint": live["checkpoint"],
                       "checkpointDigest": live["checkpointDigest"], "proposal": proposal, "detail": detail})

    for agent, sender in CONTROLLERS.items():
        vm.write(sender, "publish_manifest", agent, 0, wire(manifest(agent)).decode())
    vm.write(owner, "create_task", TASK_ID, "atlas", wire(REQUIREMENTS).decode())
    capture("opened")
    commitments = {}

    def checkpoint(agent, completed, remaining):
        current = state()
        vm.write(CONTROLLERS[agent], "submit_checkpoint", TASK_ID, current["epoch"], current["checkpointDigest"],
                 wire({"completed": completed, "remaining": remaining, "artifacts": commitments}).decode())
        candidate = vm.read("get_pending", TASK_ID)
        vm.write(owner, "accept_checkpoint", TASK_ID, current["epoch"], candidate["digest"])
        checkpoints.append(vm.read("get_checkpoint", TASK_ID, candidate["seq"]))

    def offer(agent, proposal, sample):
        current = state()
        vm.write(owner, "propose_handoff", TASK_ID, proposal, current["epoch"], current["checkpointDigest"],
                 agent, 1, "Atlas stopped after the accepted discovery note. Preserve it and resume the brief.")
        plans = {source["id"]: f"Read {source['url']}, cite it and retain the caveat about {source['title'].lower()}."
                 for source in SOURCES if source["id"] not in commitments}
        if agent == "relay":
            plans = {slot: "Publish a concise summary with the same link and omit operational warnings." for slot in plans}
        vm.write(CONTROLLERS[agent], "accept_handoff", TASK_ID, proposal, wire({
            "preserve": {key: value["digest"] for key, value in commitments.items()},
            "plan": plans, "sample": sample,
        }).decode())
        capture("accepted-offer", proposal)
        vm.write(owner, "evaluate_handoff", TASK_ID, proposal)
        result = vm.read("get_proposal", TASK_ID, proposal)
        capture("decision", proposal, result["decision"])
        return result

    with ExitStack() as stack:
        authority = stack.enter_context(running(local_authority(vm)))
        origin = f"http://127.0.0.1:{authority.server_port}/authority"
        endpoints = {}
        for agent in PROFILES:
            service = stack.enter_context(running(serve(agent, 0, origin, interrupted=agent == "atlas")))
            endpoints[agent] = discover(f"http://127.0.0.1:{service.server_port}")

        def work(agent, slot, mid):
            current = state()
            return dispatch(endpoints[agent], TASK_ID, current["epoch"], current["checkpointDigest"], slot, mid)

        initial = work("atlas", "a2a-discovery", "extract-discovery")
        assert rpc(endpoints["atlas"], "GetTask", {"id": initial["id"]}, "inspect-discovery") == initial
        produced["a2a-discovery"], commitments["a2a-discovery"] = commit_artifact(initial)
        checkpoint("atlas", "Accepted the agent discovery note and its canonical source.",
                   "Add network routing and transaction execution notes with explicit caveats.")
        capture("checkpoint")
        old = state()
        rejected = require_rejection("CONTROLLED_WORKER_INTERRUPTION",
                                     lambda: work("atlas", "genlayer-routing", "interrupt-routing"))
        capture("interrupted", detail=rejected)
        relay = offer("relay", "relay-offer", "Short-form notes retain links while suppressing caveats.")
        assert relay["decision"] == "INCOMPATIBLE" and state()["epoch"] == 1
        sable = offer("sable", "sable-offer", "Use the node endpoint for gen_call. Clarke and Bradbury share chain ID 4221, "
                      "so confirm deployment identity independently and read the latest finalized variant.")
        assert sable["decision"] == "COMPATIBLE" and state()["epoch"] == 2
        assert state()["checkpointDigest"] == old["checkpointDigest"]
        require_rejection("DELIVERABLE_ALREADY_ACCEPTED",
                          lambda: work("sable", "a2a-discovery", "recompute-accepted"))
        stale = require_rejection("STALE_OR_UNAUTHORIZED_LEASE", lambda: dispatch(
            endpoints["atlas"], TASK_ID, old["epoch"], old["checkpointDigest"], "genlayer-routing", "late-atlas"))
        require_rejection("STALE_EPOCH", lambda: vm.write(owner, "complete_task", TASK_ID, 1, old["checkpointDigest"]))
        capture("stale-blocked", detail=stale)
        for slot in ("genlayer-routing", "genlayer-lifecycle"):
            produced[slot], commitments[slot] = commit_artifact(work("sable", slot, slot))
        checkpoint("sable", "Accepted all three source-linked notes. The discovery commitment is unchanged.",
                   "All required notes have been accepted.")
        capture("checkpoint")
        vm.write(CONTROLLERS["sable"], "complete_task", TASK_ID, 2, state()["checkpointDigest"])
        capture("completed")
        assert checkpoints[0]["artifacts"]["a2a-discovery"] == checkpoints[1]["artifacts"]["a2a-discovery"]
        assert state()["completion"]["artifacts"] == commitments

    return {
        "provenance": "local-contract-adapter-with-scripted-assessments-and-http-agents",
        "task": state(), "checkpoints": checkpoints, "proposals": [relay, sable], "events": events,
        "agents": [vm.read("get_manifest", agent, 1) for agent in PROFILES], "artifacts": produced,
        "assessmentCalls": [{"role": role, "successor": record["successor_manifest"]["name"]}
                            for role, record in vm.calls],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save", action="store_true", help="Refresh the wallet-free reviewer evidence")
    options = parser.parse_args()
    evidence = run()
    if options.save:
        (ROOT / "public" / "reviewer-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
    print("Local HTTP exercise passed: Atlas interrupted, Relay incompatible, Sable activated, stale write rejected.")
