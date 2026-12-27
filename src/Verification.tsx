import { ArrowDownToLine, ArrowUpRight, FileText, FlaskConical, Radio, Workflow } from 'lucide-react';
import studio from '../artifacts/epochlatch-studio-model-preflight.json';
import studioRecord from '../artifacts/epochlatch-studio-model-preflight.json?url';
import clarkeCheck from '../artifacts/clarke-recovery-feasibility.json';
import clarkeRecord from '../artifacts/clarke-semantic-decoded-evidence.json?url';
import clarkeCheckRecord from '../artifacts/clarke-recovery-feasibility.json?url';
import architecture from '../docs/ARCHITECTURE.md?url';
import integration from '../docs/INTEGRATION.md?url';
import diagnostics from '../docs/SEMANTIC-RELIABILITY.md?url';

const authority = clarkeCheck.networkAndCurrentState.finalized;
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

export function Verification() {
  return <>
    <div className="page-title"><div className="eyebrow">Evidence</div><h1>Verification</h1>
      <p>The local replay, Studio preflight, and Clarke receipts record separate executions.</p></div>
    <div className="evidence-stack">
      <section className="evidence-entry">
        <div className="evidence-label"><span className="heading-icon"><Workflow size={18} /></span><span>Scripted assessments</span></div>
        <div><h2>Local A2A replay</h2><p>Loopback A2A workers produced the source notes. The local contract adapter used scripted leader and validator replies to exercise the handoff and stale-lease check.</p>
          <a className="evidence-link" href="/reviewer-evidence.json" download="epochlatch-local-run.json">Download local run <ArrowDownToLine size={15} /></a>
        </div>
      </section>
      <section className="evidence-entry">
        <div className="evidence-label"><span className="heading-icon"><FlaskConical size={18} /></span><span>Model-backed leader simulation</span></div>
        <div><h2>GenLayer Studio preflight</h2><p>The patched contract ran both semantic evaluations with real model responses in a single unsigned leader execution. Both preserved the checkpoint. Committee consensus was outside the scope of this check.</p>
          <ul className="evidence-outcomes">{studio.results.map(result =>
            <li key={result.agent}><strong>{result.agent === 'sable' ? 'Sable' : 'Relay'}</strong> <span>{result.decision.toLowerCase()} · epoch {result.epoch}</span></li>)}</ul>
          <a className="evidence-link" href={studioRecord} download="epochlatch-studio-model-preflight.json">Download Studio receipt evidence <ArrowDownToLine size={15} /></a>
        </div>
      </section>
      <section className="evidence-entry">
        <div className="evidence-label"><span className="heading-icon"><Radio size={18} /></span><span>Public testnet receipts</span></div>
        <div><h2>Clarke testnet</h2><p>As of {date.format(new Date(clarkeCheck.networkAndCurrentState.observedAt))}, the finalized task was open with Atlas at epoch {authority.epoch} and checkpoint {authority.checkpoint}.</p>
          <p>Relay was incompatible. The original Sable attempt and appeal reached no majority. A clarified offer returned insufficient evidence. The Studio patch has yet to be deployed to Clarke.</p>
          <div className="evidence-links">
            <a className="evidence-link" href={clarkeRecord} download="clarke-semantic-decoded-evidence.json">Download decoded receipts <ArrowDownToLine size={15} /></a>
            <a className="evidence-link" href={clarkeCheckRecord} download="clarke-recovery-feasibility.json">Download finalized-state check <ArrowDownToLine size={15} /></a>
          </div>
        </div>
      </section>
    </div>
    <section className="reference-rail" aria-label="Technical reference">
      <span className="heading-icon"><FileText size={17} /></span>
      <div><h2>Technical reference</h2><div className="evidence-links">
        <a className="evidence-link" href={architecture} download="ARCHITECTURE.md">Architecture <ArrowUpRight size={14} /></a>
        <a className="evidence-link" href={integration} download="INTEGRATION.md">Integration <ArrowUpRight size={14} /></a>
        <a className="evidence-link" href={diagnostics} download="SEMANTIC-RELIABILITY.md">Semantic reliability <ArrowUpRight size={14} /></a>
      </div></div>
    </section>
  </>;
}
