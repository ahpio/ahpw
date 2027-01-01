import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert } from '../../ui/index.js';
import type { AgentRow } from '../../bridges/agents.js';
import { awaitAgentSignIn, dropSignInFlow, finishAgentSignIn, noteSignInFlow, resumeAgentSignIn, SIGN_INS, signInKey, type SignIns } from './sign-in.js';
import { StartedFlow } from '../signin/StartedFlow.js';
import { hostSaid } from '../../bridges/said.js';
import './sign-in.css';

/**
 * An agent's sign-in, under its page's head: the host keeps it as a flow, and
 * the connectors' own step draws it, the page and the one-time code, or a
 * field for a pasted code. A sign-in this page does not hold only says that one
 * runs. The host holds the flow, so after a reload the page asks for its own
 * back and never starts one.
 */
export function SignInPanel({ host, record }: { host: string; record: AgentRow }): ReactElement | null {
  const scena = useScena();
  const { t } = useI18n();
  const signIns = useStore<SignIns>(SIGN_INS);
  const [pasted, setPasted] = useState('');
  const [flowBusy, setFlowBusy] = useState(false);
  const [flowFailure, setFlowFailure] = useState<string | null>(null);

  const mine = signIns?.[signInKey(host, record.id)];
  const flow = mine?.flow;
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

  const name = record.name || record.id;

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
          {flowFailure === null ? null : <Alert tone="danger" title={t('connectors/signIn/failed')} message={flowFailure} />}
        </div>
      </Alert>
    );
  }
  if (!flowing) return flowFailure === null ? null : <Alert tone="danger" title={t('connectors/signIn/failed')} message={flowFailure} />;
  return <Alert tone="info" message={t('agents/signIn/elsewhere', { name })} />;
}
