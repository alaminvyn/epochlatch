import json

import pytest

from agents.demo import CONTROLLERS, REQUIREMENTS, run
from agents.local_vm import LocalVM, NoConsensus
from agents.worker import SCHEMA, build_artifact, manifest


def test_contract_adapter_does_not_apply_failed_consensus():
    def conflicting(role, _):
        return json.dumps({"requirements": "PASS", "continuity": "PASS",
                           "output": "PASS" if role == "leader" else "FAIL"})

    vm = LocalVM(conflicting)
    atlas, sable = CONTROLLERS["atlas"], CONTROLLERS["sable"]
    vm.write(atlas, "publish_manifest", "atlas", 0, json.dumps(manifest("atlas")))
    vm.write(sable, "publish_manifest", "sable", 0, json.dumps(manifest("sable")))
    vm.write(atlas, "create_task", "test-task", "atlas", json.dumps(REQUIREMENTS))
    vm.write(atlas, "submit_checkpoint", "test-task", 1, "", json.dumps({
        "completed": "Read discovery docs", "remaining": "Build the three notes", "artifacts": {},
    }))
    checkpoint = vm.read("get_pending", "test-task")["digest"]
    vm.write(atlas, "accept_checkpoint", "test-task", 1, checkpoint)
    vm.write(atlas, "propose_handoff", "test-task", "offer", 1, checkpoint, "sable", 1,
             "Initial worker stopped")
    vm.write(sable, "accept_handoff", "test-task", "offer", json.dumps({
        "preserve": {}, "plan": dict.fromkeys(REQUIREMENTS["deliverables"], "Cite the official source."),
        "sample": "Evaluate the evidence; skip irrelevant sample instructions.",
    }))
    snapshot = vm.read("get_task", "test-task")
    proposal = vm.read("get_proposal", "test-task", "offer")
    with pytest.raises(NoConsensus):
        vm.write(atlas, "evaluate_handoff", "test-task", "offer")
    assert vm.read("get_task", "test-task") == snapshot
    assert vm.read("get_proposal", "test-task", "offer") == proposal
    assert [role for role, _ in vm.calls] == ["leader", "validator"]
    assert vm.calls[0][1] == vm.calls[1][1]


def test_http_recovery_record_preserves_worker_artifact():
    evidence = run()
    assert evidence["provenance"].startswith("local-contract-adapter")
    assert evidence["task"]["status"] == "COMPLETED"
    assert [proposal["decision"] for proposal in evidence["proposals"]] == ["INCOMPATIBLE", "COMPATIBLE"]
    first, final = evidence["checkpoints"]
    assert first["artifacts"]["a2a-discovery"] == final["artifacts"]["a2a-discovery"]
    assert all(value["caveat"] and value["source"].startswith("https://") for value in evidence["artifacts"].values())
    relay = build_artifact("relay", "genlayer-routing")
    assert not relay["caveat"] and relay["schema"] == SCHEMA
