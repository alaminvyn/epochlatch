"""Exercise the unsigned GLSim RPC in memory, with no transport or live LLM."""

import json
import os
from pathlib import Path

import pytest

from genlayer_py.abi import calldata
from genlayer_py.abi.transactions import serialize

pytest.importorskip("fastapi", reason="GLSim RPC extra")
pytest.importorskip("httpx", reason="GLSim in-process HTTP client")
from fastapi.testclient import TestClient
from glsim.server import create_app


ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "public" / "reviewer-evidence.json"
PASS = {"requirements": "PASS", "continuity": "PASS", "output": "PASS"}
OWNER = "0x" + "11" * 20
SUCCESSOR = "0x" + "22" * 20


def wire(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def test_unsigned_checkpoint_bound_handoffs():
    data = json.loads(FIXTURE.read_text())
    case = os.getenv("EPOCHLATCH_SABLE_REPLAY")
    proposals = [offer.copy() for offer in data["proposals"]]
    if case:
        recovery = json.loads(Path(case).read_text())
        assert recovery["boundCheckpoint"] == data["checkpoints"][0]["digest"]
        proposals[1].update(id=recovery["proposalId"], evidence=recovery["evidence"])
    task = data["task"]["id"]
    api = create_app(seed="epochlatch-unsigned")

    with TestClient(api) as client:
        def rpc(method, params, *, error=None):
            response = client.post("/api", json={"jsonrpc": "2.0", "method": method, "params": params, "id": 1}).json()
            if error:
                assert error in response.get("error", {}).get("message", ""), response
                return None
            assert "error" not in response, response
            return response["result"]

        def mock(response):
            rpc("sim_installMocks", {
                "llm_mocks": {"(?s).*Assess an agent handoff independently.*": json.dumps(response)}, "strict": True,
            })

        def local(address, method, args, sender=OWNER):
            return rpc("sim_call", {"to": address, "method": method, "args": args, "sender": sender})

        def view(address, method, args):
            return rpc("sim_read", {"to": address, "method": method, "args": args})["result"]

        def unsigned(address, method, args, sender=OWNER, *, error=None):
            # This GLSim release expects "method" in its local SDK-style RPC payload.
            call = calldata.encode({"method": method, "args": args})
            encoded = serialize([call, False])
            result = rpc("sim_call", [{"type": "write", "to": address, "from": sender, "data": encoded}], error=error)
            if not error:
                assert result["consensus_data"]["leader_receipt"][0]["execution_result"] == "SUCCESS"

        checkpoint = data["checkpoints"][0]

        address = rpc("sim_deploy", {
            "code_path": str(ROOT / "contracts" / "epochlatch.py"), "sender": OWNER,
        })["contract_address"]
        for agent in data["agents"]:
            signer = OWNER if agent["id"] == "atlas" else SUCCESSOR
            local(address, "publish_manifest", [agent["id"], 0, wire(agent["manifest"])], signer)
        local(address, "create_task", [task, "atlas", wire(data["task"]["requirements"])])
        candidate = {key: checkpoint[key] for key in ("completed", "remaining", "artifacts")}
        local(address, "submit_checkpoint", [task, 1, "", wire(candidate)])
        local(address, "accept_checkpoint", [task, 1, checkpoint["digest"]])

        for offer, answer, expected, holder, epoch in (
            (proposals[0], wire({"requirements": "FAIL", "continuity": "FAIL", "output": "FAIL"}), "INCOMPATIBLE", "atlas", 1),
            (proposals[1], "```json\n" + wire(PASS) + "\n```", "COMPATIBLE", "sable", 2),
        ):
            arguments = [task, offer["id"]]
            local(address, "propose_handoff", [
                task, offer["id"], 1, checkpoint["digest"], offer["successor"], 1, offer["justification"],
            ])
            local(address, "accept_handoff", [task, offer["id"], wire(offer["evidence"])], SUCCESSOR)
            if expected == "COMPATIBLE":
                mock('{"requirements":"FAIL","requirements":"PASS","continuity":"PASS","output":"PASS"}')
                unsigned(address, "evaluate_handoff", arguments)
                assert view(address, "get_proposal", arguments)["status"] == "ACCEPTED"
                assert view(address, "get_task", [task])["epoch"] == 1

            mock(answer)
            unsigned(address, "evaluate_handoff", arguments)
            assert view(address, "get_proposal", arguments)["status"] == "ACCEPTED"
            assert view(address, "get_task", [task])["epoch"] == 1
            local(address, "evaluate_handoff", arguments)
            assert view(address, "get_proposal", arguments)["decision"] == expected
            lease = view(address, "get_task", [task])
            assert (lease["holder"], lease["epoch"], lease["checkpointDigest"]) == (holder, epoch, checkpoint["digest"])
            assert view(address, "get_checkpoint", [task, 1])["artifacts"] == checkpoint["artifacts"]

        unsigned(address, "complete_task", [task, 1, checkpoint["digest"]], error="STALE_EPOCH")
        assert view(address, "get_task", [task])["holder"] == "sable"
