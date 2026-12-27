import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity, ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Box, Check,
  ChevronDown, CircleAlert, CircleCheck, CircleDot, Code2, Compass, FileCheck2, FileText,
  GitBranch, GitCommitHorizontal, History, Layers3, LockKeyhole, Menu, Network, Radio, ShieldCheck,
  Workflow, X,
} from 'lucide-react';
import type { Agent, Artifact, Checkpoint, Evidence, Proposal, RunEvent } from './types';
const Live = lazy(() => import('./Live').then(module => ({ default: module.Live })));

type Page = 'workspace' | 'agents' | 'history' | 'guide' | 'reviewer' | 'live';
const routes: Page[] = ['workspace', 'agents', 'history', 'guide', 'reviewer', 'live'];
const pageNames: Record<Page, string> = {
  workspace: 'Workspace', agents: 'Agent directory', history: 'Run history',
  guide: 'Integration guide', reviewer: 'Reviewer mode', live: 'Live network',
};
const navigation = [
  { page: 'workspace', icon: Layers3 },
  { page: 'agents', icon: Network },
  { page: 'history', icon: History },
  { page: 'reviewer', icon: Compass },
  { page: 'guide', icon: Code2 },
  { page: 'live', icon: Radio },
] as const;
const agentLabels: Record<string, string> = { atlas: 'Atlas', relay: 'Relay', sable: 'Sable' };
const short = (value: string) => value ? `${value.slice(0, 10)}…${value.slice(-6)}` : '—';
const epoch = (value: number) => String(value).padStart(2, '0');

function currentPage(): Page {
  const name = location.hash.slice(1) as Page;
  return routes.includes(name) ? name : 'workspace';
}

function Logo() {
  return <span className="brand"><img src="/brand/logo.svg" alt="" width={37} height={37} /><strong>EpochLatch</strong></span>;
}

function Status({ children, kind = 'neutral' }: { children: React.ReactNode; kind?: 'success' | 'warning' | 'neutral' | 'accent' }) {
  return <span className={`status ${kind}`}><span className="status-dot" />{children}</span>;
}

function PageTitle({ label, title, description }: { label: string; title: string; description: string }) {
  return <div className="page-title"><div className="eyebrow">{label}</div><h1>{title}</h1><p>{description}</p></div>;
}

function nameOf(agent: string) {
  return agentLabels[agent] ?? agent;
}

function AgentMark({ agent }: { agent: string }) {
  const Icon = agent === 'atlas' ? Box : agent === 'sable' ? ShieldCheck : Network;
  return <span className={`agent-mark ${agent}`}><Icon size={17} strokeWidth={1.75} /></span>;
}

function Hero() {
  return <section className="hero">
    <div className="hero-content">
      <div className="eyebrow hero-eyebrow"><span /> AGENT CONTINUITY PROTOCOL</div>
      <h1>Hand off work.<br /><em>Keep the checkpoint.</em></h1>
      <p>Transfer an unfinished task to a new agent while preserving accepted work and keeping one execution lease active.</p>
      <div className="hero-actions">
        <a className="button primary" href="#reviewer">Open reviewer mode <ArrowRight size={17} /></a>
        <a className="button hero-link" href="#guide">Integration guide <ArrowUpRight size={15} /></a>
      </div>
    </div>
    <div className="hero-diagram" aria-label="Compatible handoff: Atlas releases epoch 1, checkpoint 1 carries forward, and Sable receives epoch 2.">
      <div className="diagram-caption"><Workflow size={15} /> LEASE TRANSFER</div>
      <div className="diagram-node"><AgentMark agent="atlas" /><div><strong>Atlas</strong><span>Previous holder</span></div><code>01</code></div>
      <div className="diagram-rail"><ArrowDown size={15} /><span><FileCheck2 size={13} /> CHECKPOINT PRESERVED</span></div>
      <div className="diagram-node destination"><AgentMark agent="sable" /><div><strong>Sable</strong><span>Successor</span></div><code>02</code></div>
    </div>
  </section>;
}

function labelFor(event: RunEvent, proposals: Proposal[]) {
  const agent = nameOf(event.holder);
  switch (event.kind) {
    case 'opened': return { title: 'Task opened', copy: `${agent} received execution epoch ${event.epoch}.`, Icon: GitCommitHorizontal };
    case 'checkpoint': return { title: `Checkpoint ${epoch(event.checkpoint)} accepted`, copy: `${agent} preserved work for the next step.`, Icon: FileCheck2 };
    case 'interrupted': return { title: 'Atlas interrupted', copy: 'Controlled worker failure after checkpoint 01.', Icon: CircleAlert };
    case 'accepted-offer': {
      const proposal = proposals.find(item => item.id === event.proposal);
      return { title: `${nameOf(proposal?.successor ?? agent)} accepted the offer`, copy: 'Successor commitment bound to checkpoint 01.', Icon: GitBranch };
    }
    case 'decision': return {
      title: event.detail === 'COMPATIBLE' ? 'Handoff accepted' : 'Handoff rejected',
      copy: event.detail === 'COMPATIBLE' ? 'Sable activated at epoch 02.' : 'Atlas retains epoch 01.', Icon: ShieldCheck,
    };
    case 'stale-blocked': return { title: 'Previous epoch blocked', copy: 'Atlas could not commit after Sable acquired the lease.', Icon: LockKeyhole };
    case 'completed': return { title: 'Brief completed', copy: 'All source notes accepted under epoch 02.', Icon: CircleCheck };
  }
}

function ArtifactCard({ artifact }: { artifact: Artifact }) {
  return <div className="artifact"><strong>{artifact.title}</strong><p>{artifact.finding}</p>
    {artifact.caveat && <p>{artifact.caveat}</p>}
    <a href={artifact.source} target="_blank" rel="noreferrer">Official source <ArrowUpRight size={13} /></a>
  </div>;
}

function CheckpointDetails({ checkpoint, artifacts }: { checkpoint: Checkpoint; artifacts?: Record<string, Artifact> }) {
  return <section className="detail-section">
    <div className="detail-heading"><div><div className="eyebrow">ACCEPTED BY TASK OWNER</div><h3>Checkpoint {epoch(checkpoint.seq)}</h3></div>
      <Status kind="success">Accepted</Status></div>
    <dl className="description-list"><dt>Completed</dt><dd>{checkpoint.completed}</dd>
      <dt>Remaining</dt><dd>{checkpoint.remaining}</dd>
      <dt>Commitment</dt><dd><code title={checkpoint.digest}>{short(checkpoint.digest)}</code></dd>
      <dt>Previous</dt><dd><code title={checkpoint.previous}>{short(checkpoint.previous)}</code></dd></dl>
    {Object.entries(checkpoint.artifacts).map(([id, commitment]) =>
      <details key={id} className="artifact-detail"><summary><FileText size={15} /> {artifacts?.[id]?.title ?? id}<ChevronDown size={15} /></summary>
        {artifacts?.[id] && <ArtifactCard artifact={artifacts[id]} />}
        <p className="hash"><code>{commitment.ref}</code></p>
      </details>)}
  </section>;
}

function ProposalDetails({ proposal, agents, isLocal }: { proposal: Proposal; agents: Agent[]; isLocal: boolean }) {
  const successor = agents.find(agent => agent.id === proposal.successor);
  const previous = agents.find(agent => agent.id === proposal.fromAgent);
  return <section className="detail-section">
    <div className="detail-heading"><div><div className="eyebrow">{isLocal ? 'LOCAL DEMONSTRATION' : 'FINALIZED CONTRACT READ'}</div>
      <h3>{nameOf(proposal.fromAgent)} <ArrowRight size={16} /> {nameOf(proposal.successor)}</h3></div>
    <Status kind={proposal.decision === 'COMPATIBLE' ? 'success' : proposal.decision ? 'warning' : 'accent'}>
      {(proposal.decision || proposal.status).replaceAll('_', ' ')}
    </Status></div>
    <p>{proposal.justification}</p>
    <div className="compare">
      <div><small>PREVIOUS LEASE</small><strong>{previous?.name ?? nameOf(proposal.fromAgent)}</strong><p>Epoch {epoch(proposal.fromEpoch)}</p></div>
      <div><small>SUCCESSOR OFFER</small><strong>{successor?.name ?? nameOf(proposal.successor)}</strong><p>Manifest v{proposal.revision}</p></div>
    </div>
    <dl className="description-list"><dt>Bound checkpoint</dt><dd><code title={proposal.checkpoint}>{short(proposal.checkpoint)}</code></dd>
      <dt>Evidence digest</dt><dd><code title={proposal.evidenceDigest}>{short(proposal.evidenceDigest)}</code></dd>
      {proposal.decidedEpoch !== null && <><dt>Epoch after decision</dt><dd>{epoch(proposal.decidedEpoch)}</dd></>}
      {proposal.route && <><dt>Decision route</dt><dd>{proposal.route === 'SEMANTIC_CONSENSUS' ? (isLocal ? 'Scripted semantic assessment' : 'Semantic consensus') : 'Hard constraints'}</dd></>}
      {proposal.axes && Object.entries(proposal.axes).map(([key, value]) => <div className="dl-row" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
    </dl>
    {proposal.evidence && <details className="artifact-detail"><summary><FileText size={15} /> Continuity evidence <ChevronDown size={15} /></summary>
      <div className="artifact"><p>{proposal.evidence.sample}</p>
        {Object.entries(proposal.evidence.plan).map(([id, plan]) => <p key={id}><strong>{id}</strong><br />{plan}</p>)}
      </div></details>}
  </section>;
}

function Timeline({ data, selected, choose, all = false }: {
  data: Evidence; selected: number; choose: (index: number) => void; all?: boolean;
}) {
  const visible = all ? data.events.map((_, index) => index) : data.events.map((_, index) => index)
    .filter(index => !['opened', 'accepted-offer'].includes(data.events[index].kind));
  return <ol className="timeline">
    {visible.map(index => {
      const event = data.events[index], { title, copy, Icon } = labelFor(event, data.proposals);
      const future = index > selected;
      return <li key={index} className={`${index === selected ? 'selected' : ''} ${future ? 'future' : ''}`}>
        <button onClick={() => choose(index)} aria-current={index === selected ? 'step' : undefined}>
          <span className={`timeline-icon ${event.kind === 'interrupted' || event.detail === 'INCOMPATIBLE' ? 'amber' : ''}`}><Icon size={16} /></span>
          <span className="timeline-text"><strong>{title}</strong><span>{copy}</span></span>
          <code>E{epoch(event.epoch)}</code>
        </button>
      </li>;
    })}
  </ol>;
}

function AuthorityCard({ data, event }: { data: Evidence; event: RunEvent }) {
  const agent = data.agents.find(item => item.id === event.holder);
  return <section className="card authority-card">
    <div className="card-heading"><div className="heading-icon"><LockKeyhole size={17} /></div><h3>Execution authority</h3></div>
    <div className="lease"><AgentMark agent={event.holder} /><div><strong>{nameOf(event.holder)}</strong>
      <span>{event.status === 'COMPLETED' ? 'Completion holder' : 'Active holder'}</span></div>
      <span className="epoch-block"><small>EPOCH</small><strong>{epoch(event.epoch)}</strong></span></div>
    <dl className="description-list"><dt>Lease</dt><dd><Status kind={event.status === 'OPEN' ? 'success' : 'neutral'}>{event.status === 'OPEN' ? 'Active' : 'Closed'}</Status></dd>
      <dt>Manifest</dt><dd>Revision {agent?.revision ?? '—'}</dd>
      <dt>Checkpoint</dt><dd><code title={event.checkpointDigest}>{short(event.checkpointDigest)}</code></dd>
    </dl>
  </section>;
}

function TaskWorkspace({ data, cursor, select, reviewer, history }: {
  data: Evidence; cursor: number; select: (index: number) => void; reviewer?: boolean; history?: boolean;
}) {
  const [tab, setTab] = useState<'timeline' | 'requirements' | 'proposals'>('timeline');
  const event = data.events[cursor];
  const checkpoint = data.checkpoints.find(item => item.seq === event.checkpoint);
  const proposal = data.proposals.find(item => item.id === event.proposal);
  const visibleProposal = proposal && event.kind === 'accepted-offer'
    ? { ...proposal, axes: null, route: '', status: 'ACCEPTED' as const, decision: '' as const, decidedEpoch: null }
    : proposal;
  const activeProposal = data.proposals.filter(item => data.events.findIndex(step => step.kind === 'accepted-offer' && step.proposal === item.id) <= cursor);
  return <section className="workspace-section">
    <div className="section-line"><div><div className="eyebrow">RECOVERY EXERCISE</div><h2>{data.task.requirements.title}</h2></div>
      <Status kind="accent">Local run record</Status></div>
    <p className="section-intro">Follow three source-linked research notes through an interruption, two offers, and a change of authority.</p>
    {reviewer && <div className="review-controls">
      <button className="button secondary" disabled={cursor === 0} onClick={() => { select(cursor - 1); setTab('timeline'); }}><ArrowLeft size={16} /> Previous</button>
      <span aria-live="polite">Step {cursor + 1} of {data.events.length} <span>·</span> {labelFor(event, data.proposals).title}</span>
      <button className="button primary" disabled={cursor === data.events.length - 1}
        onClick={() => { select(cursor + 1); setTab('timeline'); }}>Next step <ArrowRight size={16} /></button>
    </div>}
    <div className="workspace-grid">
      <div className="card timeline-card">
        <div className="task-header"><span className="task-id"><CircleDot size={15} /> {data.task.id}</span>
          <span><FileCheck2 size={15} /> {checkpoint ? Object.keys(checkpoint.artifacts).length : 0} / {Object.keys(data.task.requirements.deliverables).length} accepted</span></div>
        <div className="tabs" aria-label="Task views">
          <button className={tab === 'timeline' ? 'active' : ''} aria-pressed={tab === 'timeline'} onClick={() => setTab('timeline')}>Timeline</button>
          <button className={tab === 'requirements' ? 'active' : ''} aria-pressed={tab === 'requirements'} onClick={() => setTab('requirements')}>Requirements</button>
          <button className={tab === 'proposals' ? 'active' : ''} aria-pressed={tab === 'proposals'} onClick={() => setTab('proposals')}>Handoff offers</button>
        </div>
        {tab === 'timeline' && <Timeline data={data} selected={cursor} choose={select} all={reviewer || history} />}
        {tab === 'requirements' && <section className="detail-section"><h3>Agreed requirements</h3><p>{data.task.requirements.scope}</p>
          <h4>Acceptance constraints</h4><p>{data.task.requirements.constraints}</p>
          <ul>{Object.entries(data.task.requirements.deliverables).map(([id, schema]) => <li key={id}>{id} <code>{schema}</code></li>)}</ul>
          <p><code title={data.task.requirementsDigest}>{short(data.task.requirementsDigest)}</code></p>
        </section>}
        {tab === 'proposals' && <div>{activeProposal.length ? activeProposal.map(item => {
          const decided = data.events.findIndex(step => step.kind === 'decision' && step.proposal === item.id) <= cursor;
          return <ProposalDetails key={item.id} agents={data.agents} isLocal proposal={decided ? item :
            { ...item, status: 'ACCEPTED', decision: '', decidedEpoch: null, axes: null, route: '' }} />;
        }) : <p className="detail-section muted">No successor has accepted an offer at this step.</p>}</div>}
        {tab === 'timeline' && visibleProposal && <ProposalDetails proposal={visibleProposal} agents={data.agents} isLocal />}
        {tab === 'timeline' && (event.kind === 'checkpoint' || event.kind === 'completed') && checkpoint &&
          <CheckpointDetails checkpoint={checkpoint} artifacts={data.artifacts} />}
        {tab === 'timeline' && event.kind === 'stale-blocked' && <section className="detail-section"><h3>Previous lease rejected</h3>
          <p>The Atlas service refused new work after reading epoch 02. The local contract rejected its epoch 01 completion.</p>
          <code>STALE_EPOCH</code></section>}
      </div>
      <div className="right-column">
        <AuthorityCard data={data} event={event} />
        <section className="card provenance"><span className="heading-icon"><Activity size={17} /></span><div><h3>Evidence source</h3>
          <p>Real loopback A2A workers produced these artifacts. The local contract adapter used scripted leader and validator responses.</p>
          <a href="/reviewer-evidence.json" download>Download run record <ArrowDownRight size={15} /></a>
        </div></section>
      </div>
    </div>
  </section>;
}

function Directory({ agents }: { agents: Agent[] }) {
  const [selected, select] = useState('atlas');
  const agent = agents.find(item => item.id === selected);
  return <><PageTitle label="CAPABILITY MANIFESTS" title="Agent directory" description="Inspect the three independent service identities used in the local recovery exercise." />
    <div className="directory-grid">{agents.map(item => <button className={`card directory-item ${selected === item.id ? 'picked' : ''}`}
      key={item.id} onClick={() => select(item.id)} aria-pressed={selected === item.id}>
      <AgentMark agent={item.id} /><div><strong>{item.name}</strong><span>{item.id}</span></div><ArrowRight size={18} /></button>)}</div>
    {agent && <section className="card directory-detail"><div className="detail-heading"><div><div className="eyebrow">LOCAL RUN IDENTITY</div>
      <h2>{agent.name}</h2></div><Status kind="accent">Manifest v{agent.revision}</Status></div>
      <dl className="description-list"><dt>Controller</dt><dd><code>{agent.controller}</code></dd>
        <dt>Digest</dt><dd><code>{agent.digest}</code></dd><dt>Method</dt><dd>{agent.manifest.method}</dd>
        <dt>Limitations</dt><dd>{agent.manifest.limitations}</dd><dt>Task types</dt><dd>{agent.manifest.taskTypes.join(', ')}</dd>
        <dt>Output schemas</dt><dd>{agent.manifest.schemas.join(', ')}</dd><dt>Capabilities</dt><dd>{agent.manifest.capabilities.join(', ')}</dd></dl>
    </section>}
  </>;
}

function Guide() {
  return <><PageTitle label="DEVELOPER INTEGRATION" title="Connect an agent" description="Bind dispatch and checkpoints to GenLayer’s finalized task state." />
    <div className="guide-grid">
      <section className="card guide-card"><span className="heading-icon"><BookOpen size={18} /></span><h2>Run the exercise</h2>
        <p>From the repository root, start the three loopback A2A workers and execute the complete recovery scenario.</p>
        <pre><code>python3 -m agents.demo</code></pre><p>The run uses the same contract source and requires no wallet or model API.</p></section>
      <section className="card guide-card"><span className="heading-icon"><ShieldCheck size={18} /></span><h2>Enforce the lease</h2>
        <p>Read <code>get_task</code> with <code>latest-final</code>. Check holder, epoch, status, and checkpoint digest before dispatch and at commit. The contract rechecks authority on writes.</p>
        <pre><code>{'const task = await client.readContract({\n  address, functionName: "get_task",\n  args: [taskId],\n  transactionHashVariant: "latest-final",\n});'}</code></pre></section>
      <section className="card guide-card"><span className="heading-icon"><Workflow size={18} /></span><h2>Use A2A discovery</h2>
        <p>Resolve the Agent Card at <code>/.well-known/agent-card.json</code>. Send <code>SendMessage</code> with one data part over JSON-RPC and <code>A2A-Version: 1.0</code>.</p></section>
      <section className="card guide-card"><span className="heading-icon"><GitBranch size={18} /></span><h2>Complete the handoff</h2>
        <p>The task owner proposes a successor. The successor accepts the bound checkpoint and commits a plan. After assessment, read back the finalized lease before resuming.</p></section>
    </div>
  </>;
}

export function App() {
  const [page, setPage] = useState(currentPage);
  const [menu, setMenu] = useState(false);
  const [data, setData] = useState<Evidence | null>(null);
  const [error, setError] = useState('');
  const [workspace, setWorkspace] = useState(6);
  const [review, setReview] = useState(0);
  const [history, setHistory] = useState(9);
  useEffect(() => {
    function navigate() {
      setPage(currentPage());
      setMenu(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    const cancel = new AbortController();
    fetch('/reviewer-evidence.json', { signal: cancel.signal }).then(response => {
      if (!response.ok) throw new Error('Local run evidence could not be loaded.');
      return response.json();
    }).then(record => { if (!cancel.signal.aborted) setData(record); })
      .catch(failure => { if (!cancel.signal.aborted) setError(String(failure.message)); });
    return () => cancel.abort();
  }, []);
  return <div className="shell">
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a>
    <aside className={`sidebar ${menu ? 'open' : ''}`} aria-label="Sidebar">
      <a className="sidebar-brand" href="#workspace" aria-label="EpochLatch home"><Logo /></a>
      <div className="sidebar-heading">PROTOCOL</div>
      <nav aria-label="Main navigation">{navigation.map(({ page: target, icon: Icon }) => <a key={target}
        className={page === target ? 'current' : ''} href={`#${target}`} aria-current={page === target ? 'page' : undefined}>
        <Icon size={18} strokeWidth={1.7} /> <span>{pageNames[target]}</span></a>)}</nav>
      <div className="sidebar-footer"><span className="footer-icon"><GitBranch size={17} /></span><div><strong>GenLayer + A2A</strong><small>EpochLatch protocol v1</small></div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <button className="mobile-menu" type="button" aria-expanded={menu} aria-label={menu ? 'Close navigation' : 'Open navigation'} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        <div className="breadcrumb"><span>EpochLatch</span><span className="slash">/</span><strong>{pageNames[page]}</strong></div>
        <a className="live-link" href="#live"><Radio size={15} /> <span>Live network</span> <ArrowUpRight size={13} /></a>
      </header>
      <main id="main-content" tabIndex={-1} className="content">
        {page === 'workspace' && <Hero />}
        {page === 'reviewer' && <PageTitle label="WALLET-FREE REVIEW" title="Trace a handoff" description="Walk through the saved local run. Every step shows the holder, epoch, and most recently accepted checkpoint." />}
        {page === 'history' && <PageTitle label="RECOVERY HISTORY" title="Execution record" description="Inspect the interruption, successor decisions, and completion in the order they occurred." />}
        {page === 'guide' && <Guide />}
        {page === 'live' && <Suspense fallback={<p role="status">Loading live tools…</p>}><Live /></Suspense>}
        {['workspace', 'reviewer', 'history', 'agents'].includes(page) && (!data
          ? <p className="card detail-section" role="status">{error || 'Loading the local run record…'}</p>
          : page === 'agents' ? <Directory agents={data.agents} />
          : <TaskWorkspace key={page} data={data} cursor={page === 'workspace' ? workspace : page === 'history' ? history : review}
            select={page === 'workspace' ? setWorkspace : page === 'history' ? setHistory : setReview}
            reviewer={page === 'reviewer'} history={page === 'history'} />)}
        <footer className="bottom"><span>EpochLatch</span><a href="#guide">Developer integration <ArrowUpRight size={13} /></a></footer>
      </main>
    </div>
  </div>;
}
