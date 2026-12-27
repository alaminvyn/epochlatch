import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { TrackedStatus } from '@genlayer/transaction-kit';
import { ArrowRight, ArrowUpRight, CircleAlert, FileCheck2, Radio, Wallet as WalletIcon } from 'lucide-react';
import {
  contractAddress, defaultTask, getWallet, loadAgent, loadProposal, loadTask, network, networkKey,
  prepareWallet, QUOTE_TTL, readReceiptBinding, receiptSucceeded, statusExplorer, TOKEN, track, walletError,
} from './network';
import type { Address } from './network';
import type { Agent } from './types';

const methodSpecs = {
  publish_manifest: { label: 'Publish agent manifest', fields: ['Agent ID', 'Expected revision', 'Manifest JSON'] },
  create_task: { label: 'Create task', fields: ['Task ID', 'Initial agent ID', 'Requirements JSON'] },
  submit_checkpoint: { label: 'Submit checkpoint', fields: ['Task ID', 'Epoch', 'Previous checkpoint digest', 'Checkpoint JSON'] },
  accept_checkpoint: { label: 'Accept checkpoint', fields: ['Task ID', 'Epoch', 'Candidate digest'] },
  propose_handoff: { label: 'Propose handoff', fields: ['Task ID', 'Proposal ID', 'Epoch', 'Accepted checkpoint digest', 'Successor agent ID', 'Successor revision', 'Justification'] },
  accept_handoff: { label: 'Accept handoff', fields: ['Task ID', 'Proposal ID', 'Evidence JSON'] },
  evaluate_handoff: { label: 'Evaluate handoff', fields: ['Task ID', 'Proposal ID'] },
  complete_task: { label: 'Complete task', fields: ['Task ID', 'Epoch', 'Accepted checkpoint digest'] },
} as const;

type Method = keyof typeof methodSpecs;
type WalletQuote = Awaited<ReturnType<typeof prepareWallet>>;
type TaskRead = Awaited<ReturnType<typeof loadTask>>;
type Tracked = { id: Address; method: Method; subject: string; proposal?: string; evmOnly?: boolean };
const storageKey = `epochlatch.pending.${networkKey}.${contractAddress}`;
const fullHash = /^0x[0-9a-f]{64}$/i;
let signingInThisTab = false;

function readPending(): Tracked | null {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    return data && fullHash.test(data.id) && Object.hasOwn(methodSpecs, data.method) &&
      TOKEN.test(data.subject) ? data : null;
  } catch {
    return null;
  }
}

function persistPending(data: Tracked | null) {
  if (data) localStorage.setItem(storageKey, JSON.stringify(data));
  else localStorage.removeItem(storageKey);
}

function formatArgs(method: Method, values: string[]) {
  return methodSpecs[method].fields.map((field, index) => {
    const value = (values[index] ?? '').trim();
    if (field.endsWith('JSON')) {
      const object = JSON.parse(value);
      if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error(`${field} must be an object.`);
      return value;
    }
    if (/revision|Epoch/.test(field)) {
      if (!/^\d{1,18}$/.test(value)) throw new Error(`${field} must be a nonnegative integer.`);
      return BigInt(value);
    }
    if (field.includes('digest')) {
      if (field === 'Previous checkpoint digest' && !value) return '';
      if (!/^[a-f0-9]{64}$/.test(value)) throw new Error(`${field} must be a 64-character hex digest.`);
      return value;
    }
    if (field.endsWith('ID') && !TOKEN.test(value)) throw new Error(`Enter a valid ${field.toLowerCase()}.`);
    if (!value) throw new Error(`${field} is required.`);
    return value;
  });
}

function formatGen(value: bigint) {
  const whole = value / 10n ** 18n;
  const fraction = String(value % 10n ** 18n).padStart(18, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

export function Live({ transactionsOnHold }: { transactionsOnHold: boolean }) {
  const [query, setQuery] = useState(defaultTask);
  const [agentQuery, setAgentQuery] = useState('');
  const [revision, setRevision] = useState('');
  const [result, setResult] = useState<TaskRead>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [readMessage, setReadMessage] = useState('');
  const [agentMessage, setAgentMessage] = useState('');
  const [method, setMethod] = useState<Method>('propose_handoff');
  const [values, setValues] = useState<string[]>([defaultTask]);
  const [quote, setQuote] = useState<WalletQuote | null>(null);
  const [pending, setPending] = useState<Tracked | null>(readPending);
  const [status, setStatus] = useState<TrackedStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [consensus, setConsensus] = useState('');
  const [receipt, setReceipt] = useState<Tracked | null>(null);
  const [recovered, setRecovered] = useState('');
  const [foreignId, setForeignId] = useState('');
  const flight = useRef(false);
  const changed = useRef(0);

  useEffect(() => {
    const provider = getWallet();
    function reset() {
      changed.current += 1;
      setQuote(null);
    }
    const synchronize = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      setPending(readPending());
      reset();
    };
    window.addEventListener('storage', synchronize);
    provider?.on?.('accountsChanged', reset);
    provider?.on?.('chainChanged', reset);
    return () => {
      window.removeEventListener('storage', synchronize);
      provider?.removeListener?.('accountsChanged', reset);
      provider?.removeListener?.('chainChanged', reset);
    };
  }, []);

  useEffect(() => {
    if (!quote) return;
    const timer = window.setTimeout(() => {
      setQuote(null);
      setMessage('The fee quote expired. Request a new quote.');
    }, Math.max(0, QUOTE_TTL - (Date.now() - quote.issued)));
    return () => clearTimeout(timer);
  }, [quote]);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setReadMessage('Reading finalized state…');
    setResult(null);
    try {
      const read = await loadTask(query.trim());
      setResult(read);
      setReadMessage(read ? '' : 'No finalized task exists with that ID.');
    } catch (error) { setReadMessage(walletError(error)); }
  }

  async function inspectAgent(event: FormEvent) {
    event.preventDefault();
    setAgent(null);
    setAgentMessage('Reading finalized manifest…');
    try {
      if (revision && !/^\d{1,18}$/.test(revision)) throw new Error('Revision must be a nonnegative integer.');
      const read = await loadAgent(agentQuery.trim(), revision ? BigInt(revision) : undefined);
      setAgent(read);
      setAgentMessage(read ? '' : 'No finalized manifest exists for that selection.');
    } catch (error) { setAgentMessage(walletError(error)); }
  }

  function remember(data: Tracked | null) {
    // Keep volatile state even if the browser has storage disabled.
    setPending(data);
    try { persistPending(data); } catch { /* browser storage unavailable */ }
  }

  async function verifyFinal(data: Tracked) {
    const last = await track(data.id, setStatus);
    if (receiptSucceeded(last)) {
      const outcome = await readReceiptBinding(data.id, data.method, data.subject, data.proposal);
      setConsensus(outcome || '');
      if (data.method === 'publish_manifest') {
        const read = await loadAgent(data.subject);
        if (!read) throw new Error('Successful execution returned, but the finalized manifest read is unavailable.');
        setAgent(read);
        setAgentQuery(data.subject);
        setMessage(`Execution succeeded. Finalized manifest revision ${read.revision} read back.`);
      } else {
        const read = await loadTask(data.subject);
        if (!read) throw new Error('Successful execution returned, but the finalized task read is unavailable.');
        setResult(read);
        setQuery(data.subject);
        setReadMessage('');
        const evaluated = data.proposal ? await loadProposal(data.subject, data.proposal) : null;
        if (data.proposal && !evaluated) throw new Error('Finalized proposal readback is unavailable.');
        setMessage(evaluated
          ? `Execution succeeded. Finalized offer: ${evaluated.decision || evaluated.status}. Current epoch: ${read.task.epoch}.`
          : `Execution succeeded. Finalized task read back at epoch ${read.task.epoch}.`);
      }
    } else if (last.statusName === 'FINALIZED' && last.executionResultName) {
      setMessage(`Finalized with execution result ${last.executionResultName}. No successful write was verified.`);
    } else {
      setMessage(`Network status: ${last.statusName ?? 'unavailable'}. Track again to check for a later decision.`);
      return;
    }
    setReceipt(data);
    remember(null);
  }

  async function estimate(event: FormEvent) {
    event.preventDefault();
    if (transactionsOnHold || flight.current || pending) return;
    flight.current = true;
    setBusy(true);
    setQuote(null);
    setMessage('');
    const version = changed.current;
    try {
      const prepared = await prepareWallet(method, formatArgs(method, values));
      if (version === changed.current) setQuote(prepared);
      else setMessage('Wallet selection changed while quoting. Request a new quote for this account.');
    } catch (error) { setMessage(walletError(error)); }
    finally { flight.current = false; setBusy(false); }
  }

  async function sign() {
    if (transactionsOnHold || !quote || flight.current || pending) return;
    const selected = quote;
    const selectedMethod = selected.tx.kind === 'write' ? selected.tx.method as Method : method;
    const subject = String(selected.tx.args?.[0]);
    const proposal = ['propose_handoff', 'accept_handoff', 'evaluate_handoff'].includes(selectedMethod)
      ? String(selected.tx.args?.[1]) : undefined;
    flight.current = true;
    setBusy(true);
    setQuote(null);
    setStatus(null);
    setConsensus('');
    setReceipt(null);
    setMessage('Confirm the test transaction in your wallet.');
    let id: Address | undefined;
    try {
      const submitOnce = async () => {
        if (signingInThisTab || readPending()) throw new Error('A test transaction is already in progress.');
        signingInThisTab = true;
        try {
          const sent = await selected.submit(selected.issued);
          id = sent.genlayerTxId;
          const entry = { id, method: selectedMethod, subject, proposal };
          remember(entry);
          return entry;
        } catch (error) {
          const evm = selected.evmHash();
          if (evm) remember({ id: evm, method: selectedMethod, subject, proposal, evmOnly: true });
          throw error;
        } finally {
          signingInThisTab = false;
        }
      };
      const entry = navigator.locks ? await navigator.locks.request(storageKey, { ifAvailable: true }, lock => {
        if (!lock) throw new Error('A test transaction is already in progress in another tab.');
        return submitOnce();
      }) : await submitOnce();
      setMessage('Submitted. Waiting for GenLayer execution and finality.');
      await verifyFinal(entry);
    } catch (error) {
      const evm = selected.evmHash();
      if (!id && evm) {
        setMessage('The wallet submitted an EVM transaction. Recover its GenLayer transaction ID before making another write.');
      } else setMessage(walletError(error));
    } finally { flight.current = false; setBusy(false); }
  }

  async function resume() {
    if (flight.current || !pending) return;
    if (pending.evmOnly && !fullHash.test(recovered.trim())) {
      setMessage('Enter the GenLayer transaction ID from the explorer.');
      return;
    }
    const entry = pending.evmOnly ? { ...pending, id: recovered.trim() as Address, evmOnly: false } : pending;
    if (pending.evmOnly) remember(entry);
    flight.current = true;
    setBusy(true);
    setMessage('Tracking GenLayer transaction…');
    try { await verifyFinal(entry); }
    catch (error) { setMessage(walletError(error)); }
    finally { flight.current = false; setBusy(false); }
  }

  async function inspectExternal(event: FormEvent) {
    event.preventDefault();
    if (flight.current || pending) return;
    if (!fullHash.test(foreignId.trim())) {
      setMessage('Enter a GenLayer transaction ID.');
      return;
    }
    flight.current = true;
    setBusy(true);
    setStatus(null);
    setConsensus('');
    setReceipt(null);
    try {
      const item = await track(foreignId.trim() as Address, setStatus);
      setMessage(receiptSucceeded(item) ? 'Finalized with successful execution. Use the task lookup to read state.' :
        'The network did not report successful finalized execution.');
    } catch (error) { setMessage(walletError(error)); }
    finally { flight.current = false; setBusy(false); }
  }

  const enabled = !!(network && contractAddress);
  const currentId = pending?.id ?? receipt?.id ?? status?.genlayerTxId;
  const explorer = currentId && statusExplorer(currentId);
  return <>
    <div className="page-title"><div className="eyebrow">GENLAYER RPC</div><h1>Live network</h1>
      <p>Read finalized task authority and verify existing GenLayer transactions.</p></div>
    <section className="card live-banner"><span className="heading-icon"><Radio size={18} /></span>
      <div><h2>{network ? network.name : 'Unknown configured network'}</h2>
        <p>{enabled ? `Chain ${network && network.chain.id} · ${contractAddress}` : 'Live state unavailable. No approved deployment address is configured.'}</p></div>
      {transactionsOnHold && <span className="event-tag warning hold-tag">Transactions on hold</span>}
      {!enabled && <a className="button secondary" href="#verification">See verification evidence <ArrowRight size={16} /></a>}
    </section>
    {enabled && <div className="live-grid">
      <section className="card live-card"><h2>Finalized task</h2>
        <form onSubmit={lookup}><label htmlFor="task-lookup">Task ID</label><div className="field-row">
          <input id="task-lookup" value={query} onChange={event => setQuery(event.target.value)} maxLength={48} required />
          <button className="button secondary">Read task</button></div></form>
        <p role="status">{readMessage}</p>
        {result && <div className="live-result">
          <h3>{result.task.requirements.title}</h3>
          <p>Holder <strong>{result.task.holder}</strong> · Epoch {result.task.epoch} · {result.task.status}</p>
          <p>{result.task.requirements.scope}</p><p>{result.task.requirements.constraints}</p>
          <p>Accepted checkpoint <code>{result.task.checkpointDigest || '—'}</code></p>
          {result.pending && <p>Pending candidate <code>{result.pending.digest}</code></p>}
          {result.checkpoints.map(item => <details key={item.digest} className="artifact-detail">
            <summary><FileCheck2 size={16} /> Checkpoint {item.seq}</summary><div className="artifact">
              <p>{item.completed}</p><p>{item.remaining}</p><pre>{JSON.stringify(item.artifacts, null, 2)}</pre>
            </div></details>)}
          {result.proposals.map(item => <details key={item.id} className="artifact-detail">
            <summary>{item.successor} · {item.decision || item.status}</summary><div className="artifact">
              <p>Previous holder {item.fromAgent} · Epoch {item.fromEpoch} · Manifest {item.revision}</p><p>{item.justification}</p>
              <pre>{JSON.stringify({ evidence: item.evidence, axes: item.axes, decidedEpoch: item.decidedEpoch }, null, 2)}</pre>
            </div></details>)}
          {result.task.completion && <p>Completion committed at epoch {result.task.completion.epoch}.</p>}
        </div>}
        <h2>Agent manifest</h2>
        <form onSubmit={inspectAgent}><label htmlFor="agent-lookup">Agent ID</label>
          <input id="agent-lookup" value={agentQuery} onChange={event => setAgentQuery(event.target.value)} required />
          <label htmlFor="agent-revision">Revision (optional)</label><div className="field-row">
            <input id="agent-revision" inputMode="numeric" value={revision} onChange={event => setRevision(event.target.value)} />
            <button className="button secondary">Read agent</button></div></form>
        <p role="status">{agentMessage}</p>
        {agent && <div className="live-result"><h3>{agent.name} · v{agent.revision}</h3><p>{agent.manifest.method}</p>
          <p>{agent.manifest.limitations}</p><p>{agent.manifest.schemas.join(', ')}</p><p>{agent.manifest.capabilities.join(', ')}</p></div>}
      </section>
      <section className="card live-card">
        <div className="card-heading"><span className="heading-icon"><WalletIcon size={17} /></span><h2>Wallet transaction</h2></div>
        {transactionsOnHold ? <p>Wallet submissions are on hold. Receipt tracking remains available.</p> : <form onSubmit={estimate}>
          <fieldset disabled={busy || !!pending}>
            <label htmlFor="write-method">Contract method</label><select id="write-method" value={method}
              onChange={event => { setMethod(event.target.value as Method); setValues([query]); setQuote(null); }}>
              {Object.entries(methodSpecs).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
            </select>
            {methodSpecs[method].fields.map((field, index) => {
              const id = `arg-${index}`;
              const props = { id, value: values[index] ?? '', onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                const value = event.target.value;
                setValues(previous => { const next = [...previous]; next[index] = value; return next; });
                setQuote(null);
              } };
              return <div key={field}><label htmlFor={id}>{field}</label>
                {field.endsWith('JSON') || field === 'Justification' ? <textarea {...props} rows={3} required /> :
                  <input {...props} required={field !== 'Previous checkpoint digest'} />}</div>;
            })}
            <button className="button primary" type="submit">Get live fee quote <ArrowRight size={16} /></button>
          </fieldset>
        </form>}
        {!transactionsOnHold && quote && <div className="quote"><strong>{formatGen(quote.quote.feeValue)} GEN deposit</strong>
          <p>{quote.quote.source === 'developer' ? 'Measured allocation' : 'Live network allocation'} · {quote.quote.verification.status} · EVM gas additional</p>
          <p><code>{quote.account}</code></p><button className="button primary" disabled={busy} onClick={sign}>Open wallet confirmation <ArrowRight size={16} /></button></div>}
        {pending && <div className="quote">
          {pending.evmOnly && <><label htmlFor="recover-id">GenLayer transaction ID</label>
            <input id="recover-id" value={recovered} onChange={event => setRecovered(event.target.value)} /></>}
          <button className="button secondary" disabled={busy} onClick={resume}>Resume transaction tracking</button></div>}
        {!pending && <form onSubmit={inspectExternal}><label htmlFor="track-id">Track an existing GenLayer ID</label>
          <div className="field-row"><input id="track-id" value={foreignId} onChange={event => setForeignId(event.target.value)} />
            <button className="button secondary" disabled={busy}>Track</button></div></form>}
        {(message || status) && <div className="tx-status" role="status">
          <CircleAlert size={17} /><div>{message && <p>{message}</p>}
            {status && <p>{status.statusName || status.phase} · {status.executionResultName || 'Execution result pending'}</p>}
            {consensus && <p>Consensus result: {consensus}</p>}
            {explorer && <a href={explorer} target="_blank" rel="noreferrer">Open explorer <ArrowUpRight size={14} /></a>}</div></div>}
      </section>
    </div>}
  </>;
}
