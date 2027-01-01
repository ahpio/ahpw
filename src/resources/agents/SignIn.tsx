import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Note } from '../../ui/index.js';
import type { AgentRow } from '../../bridges/agents.js';
import type { Operation } from '../../bridges/operations.js';
import { CodeInput } from './CodeInput.js';
import { awaitAgentSignIn, dropSignInFlow, finishAgentSignIn, noteSignInFlow, openSignInPage, resumeAgentSignIn, sendCode, SIGN_INS, signInKey, type SignIns } from './sign-in.js';
import { StartedFlow } from '../signin/StartedFlow.js';
import { hostSaid } from '../../bridges/said.js';
import './sign-in.css';

/**
 * An agent's sign-in, under its page's head: while it runs, "Open sign-in
 * page", a field for the code that page shows with Send code, and Open
 * terminal; once it failed, Open terminal, so what the program wrote can be
 * read. A sign-in this page did not start, which sends it no frames, only says
 * that one runs. The code field shows only while the person may send a code.
 *
 * A sign-in the host keeps as a flow (`signin`) is drawn by the connectors'
 * own step: the page and the one-time code, or a field for a pasted code. The
 * host holds it, so after a reload the page asks for its own back and never
 * starts one.
 */
export function SignInPanel({ host, record, code }: { host: string; record: AgentRow; code?: Operation }): ReactElement | null {
  const scena = useScena();
  const { t } = useI18n();
  const signIns = useStore<SignIns>(SIGN_INS);
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const [flowBusy, setFlowBusy] = useState(false);
  const [flowFailure, setFlowFailure] = useState<string | null>(null);

  const mine = signIns?.[signInKey(host, record.id)];
  const flow = mine?.flow;
  const running = (record.operation?.id === 'login' || record.operation?.id === 'signin') && record.operation.status === 'running';
  const flowing = record.operation?.id === 'signin' && record.operation.status === 'running';

  // A reload loses the flow the page held, so the page asks the host for its own, which starts none.
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (!flowing || mine !== undefined || asked.current === record.id) return;
    asked.current = record.id;
    void resumeAgentSignIn(host, record.id).then((answer) => { noteSignInFlow(scena.store, host, record.id, answer); }, () => {});
  }, [flowing, mine, host, record.id, scena.store]);

  // A flow that ends by itself is waited for; its outcome ends the step, and a refusal is shown.
  const waiting = useRef<string | null>(null);
  useEffect(() => {
    if (flow === undefined || flow.kind === 'code' || waiting.current === flow.state) return;
    waiting.current = flow.state;
    const state = flow.state;
    awaitAgentSignIn(host, record.id, state, flow.until).then(
      () => { dropSignInFlow(scena.store, host, record.id); },
      (caught: unknown) => { setFlowFailure(hostSaid(caught)); dropSignInFlow(scena.store, host, record.id); },
    );
  }, [flow, host, record.id, scena.store]);

  const finishFlow = (): void => {
    if (flow === undefined || pasted === '' || flowBusy) return;
    setFlowBusy(true);
    setFlowFailure(null);
    const sent = pasted;
    setPasted('');
    finishAgentSignIn(host, record.id, flow.state, sent).then(
      () => { setFlowBusy(false); dropSignInFlow(scena.store, host, record.id); },
      (caught: unknown) => { setFlowBusy(false); setFlowFailure(hostSaid(caught)); },
    );
  };
  const cancelFlow = (): void => { setPasted(''); setFlowFailure(null); dropSignInFlow(scena.store, host, record.id); };

  const failure = record.alerts?.find((alert) => alert.ref === 'login' && alert.level === 'error');
  const name = record.name || record.id;
  const terminal = mine?.terminal === undefined ? null : (
    <Button label={t('agents/signIn/openTerminal')} onClick={() => void scena.commands.execute('ahp.openTerminal', { host, uri: mine.terminal })} />
  );

  if (flow !== undefined) {
    return (
      <Alert tone="info" title={t('agents/signIn/title', { name })}>
        <div className="web-agent-signin">
          <StartedFlow
            flow={flow.kind === 'code' ? 'code' : 'device'}
            url={flow.url}
            {...(flow.code === undefined ? {} : { code: flow.code })}
            {...(flow.message === undefined ? {} : { message: flow.message })}
            busy={flowBusy}
            pasted={pasted}
            onPasted={setPasted}
            onFinish={finishFlow}
            onCancel={cancelFlow}
          />
          {terminal === null ? null : <div className="web-agent-signin__actions">{terminal}</div>}
          {flowFailure === null ? null : <Alert tone="danger" title={t('connectors/signIn/failed')} message={flowFailure} />}
        </div>
      </Alert>
    );
  }
  if (!running) {
    if (flowFailure !== null) return <Alert tone="danger" title={t('connectors/signIn/failed')} message={flowFailure} />;
    if (failure === undefined || terminal === null) return null;
    return (
      <Alert tone="danger" title={t('agents/signIn/failed', { name })}>
        <div className="web-agent-signin">
          <span>{failure.text}</span>
          <div className="web-agent-signin__actions">{terminal}</div>
        </div>
      </Alert>
    );
  }
  if (mine === undefined || mine.ended === true) return <Alert tone="info" message={t('agents/signIn/elsewhere', { name })} />;

  const send = async (): Promise<void> => {
    const input = field.current;
    if (input === null || code === undefined || busy || input.value.trim() === '') return;
    setBusy(true);
    setRefusal(null);
    const said = await sendCode(host, record.id, code, input);
    setFilled(false);
    setBusy(false);
    setSent(said === null);
    setRefusal(said);
  };

  return (
    <Alert tone="info" title={t('agents/signIn/title', { name })}>
      <div className="web-agent-signin">
        <span>{mine.link === undefined ? t('agents/signIn/waiting') : t('agents/signIn/step')}</span>
        <div className="web-agent-signin__actions">
          {mine.link === undefined ? null : <Button label={t('agents/signIn/openPage')} variant="primary" onClick={() => { openSignInPage(mine.link); }} />}
          {terminal}
        </div>
        {code === undefined ? null : (
          <div className="web-agent-signin__code">
            <CodeInput id={id} label={t('agents/signIn/code')} inputRef={field} disabled={busy} onFilled={setFilled} onEnter={() => void send()} />
            <Button label={t('agents/signIn/send')} variant="primary" disabled={busy || !filled} onClick={() => void send()} />
          </div>
        )}
        {sent ? <Note>{t('agents/signIn/sent')}</Note> : null}
        {refusal === null ? null : <Alert tone="danger" title={t('agents/signIn/refused')} message={refusal} />}
      </div>
    </Alert>
  );
}
