export type Authority = {
  id: string;
  owner: string;
  holder: string;
  holderRevision: number;
  epoch: number;
  status: 'OPEN' | 'COMPLETED';
  checkpoint: number;
  checkpointDigest: string;
  requirementsDigest: string;
  proposalCount: number;
  lastHandoff: string;
  requirements: {
    title: string;
    scope: string;
    constraints: string;
    taskType: string;
    capabilities: string[];
    deliverables: Record<string, string>;
  };
  completion: { epoch: number; holder: string; checkpoint: string; artifacts: Commitments } | null;
};

export type Commitments = Record<string, { ref: string; digest: string; schema: string }>;

export type Checkpoint = {
  task: string;
  holder: string;
  epoch: number;
  seq: number;
  digest: string;
  previous: string;
  completed: string;
  remaining: string;
  artifacts: Commitments;
};

export type Agent = {
  id: string;
  name: string;
  controller: string;
  revision: number;
  digest: string;
  manifest: { name: string; taskTypes: string[]; schemas: string[]; capabilities: string[]; limitations: string; method: string };
};

export type Proposal = {
  id: string;
  successor: string;
  fromAgent: string;
  fromEpoch: number;
  revision: number;
  checkpoint: string;
  checkpointSeq: number;
  manifestDigest: string;
  requirementsDigest: string;
  status: 'PROPOSED' | 'ACCEPTED' | 'DECIDED';
  decision: '' | 'COMPATIBLE' | 'INCOMPATIBLE' | 'INSUFFICIENT_EVIDENCE';
  decidedEpoch: number | null;
  route: string;
  justification: string;
  evidence: { preserve: Record<string, string>; plan: Record<string, string>; sample: string } | null;
  evidenceDigest: string;
  axes: Record<string, 'PASS' | 'FAIL' | 'UNCLEAR'> | null;
};

export type RunEvent = {
  kind: 'opened' | 'checkpoint' | 'interrupted' | 'accepted-offer' | 'decision' | 'stale-blocked' | 'completed';
  epoch: number;
  holder: string;
  status: Authority['status'];
  checkpoint: number;
  checkpointDigest: string;
  proposal: string | null;
  detail: string | null;
};

export type Artifact = { schema: string; id: string; title: string; finding: string; source: string; caveat: string };

export type Evidence = {
  provenance: string;
  task: Authority;
  checkpoints: Checkpoint[];
  proposals: Proposal[];
  events: RunEvent[];
  agents: Agent[];
  artifacts: Record<string, Artifact>;
};
