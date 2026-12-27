"""Small local adapter for the demo. Executes contract Python with scripted model replies."""

import copy
import importlib.util
import json
import sys
import threading
from contextlib import contextmanager
from pathlib import Path
from types import ModuleType, SimpleNamespace


CONTRACT = Path(__file__).parents[1] / "contracts" / "epochlatch.py"


class UserError(Exception):
    pass


class NoConsensus(Exception):
    pass


class Return:
    def __init__(self, calldata):
        self.calldata = calldata


@contextmanager
def modules(replacements):
    originals = {name: sys.modules.get(name) for name in replacements}
    sys.modules.update(replacements)
    try:
        yield
    finally:
        for name, original in originals.items():
            if original is None:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = original


class LocalVM:
    def __init__(self, model):
        self.lock = threading.RLock()
        self.model = model
        self.calls = []
        self.message = SimpleNamespace(sender_address="")
        gl = ModuleType("genlayer")
        gl.contract = SimpleNamespace(Contract=object)
        gl.public = SimpleNamespace(view=lambda fn: fn, write=lambda fn: fn)
        gl.message = self.message
        gl.vm = SimpleNamespace(UserError=UserError, Return=Return, Result=object, run_nondet=self.nondet)
        gl.nondet = SimpleNamespace(exec_prompt=self.prompt)
        storage = ModuleType("genlayer.storage")
        storage.TreeMap = dict
        types = ModuleType("genlayer.types")
        types.u256 = int
        spec = importlib.util.spec_from_file_location("epochlatch_demo_contract", CONTRACT)
        contract = importlib.util.module_from_spec(spec)
        with modules({"genlayer": gl, "genlayer.storage": storage, "genlayer.types": types}):
            spec.loader.exec_module(contract)
        self.contract = contract.EpochLatch()
        for name in self.contract.__annotations__:
            setattr(self.contract, name, {})

    def nondet(self, leader, validator):
        self.role = "leader"
        result = leader()
        self.role = "validator"
        if not validator(Return(result)):
            raise NoConsensus("INDEPENDENT_ASSESSMENT_DISAGREED")
        return result

    def prompt(self, prompt, response_format):
        evidence = json.loads(prompt.split("\nRECORD:\n", 1)[1])
        self.calls.append((self.role, copy.deepcopy(evidence)))
        return self.model(self.role, evidence)

    def read(self, method, *args):
        with self.lock:
            return copy.deepcopy(getattr(self.contract, method)(*args))

    def write(self, sender, method, *args):
        with self.lock:
            snapshot = copy.deepcopy(vars(self.contract))
            self.message.sender_address = sender
            try:
                getattr(self.contract, method)(*args)
            except Exception:
                vars(self.contract).update(snapshot)
                raise
