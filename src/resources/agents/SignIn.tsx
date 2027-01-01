import { useId, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, Note } from '../../ui/index.js';
import type { AgentRow } from '../../bridges/agents.js';
import type { Operation } from '../../bridges/operations.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import { CodeInput } from './CodeInput.js';
import { openSignInPage, sendCode, SIGN_INS, signInKey, type SignIns } from './sign-in.js';
import './sign-in.css';

/**
 * An agent's sign-in, under its page's head: while it runs, "Open sign-in
 * page", a field for the code that page shows with Send code, and Open
 * terminal; with a one-time code from the host, the code beside them to copy
 * and enter on that page; once it failed, Open terminal, so what the program wrote can be
 * read. A sign-in this page did not start, which sends it no frames, only says
 * that one runs. The code field shows only while the person may send a code.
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

  const mine = signIns?.[signInKey(host, record.id)];
  const running = record.operation?.id === 'login' && record.operation.status === 'running';
  const failure = record.alerts?.find((alert) => alert.ref === 'login' && alert.level === 'error');
  const name = record.name || record.id;
  const terminal = mine?.terminal === undefined ? null : (
    <Button label={t('agents/signIn/openTerminal')} onClick={() => void scena.commands.execute('ahp.openTerminal', { host, uri: mine.terminal })} />
  );

  if (!running) {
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
        <span>{mine.link === undefined ? t('agents/signIn/waiting') : mine.userCode === undefined ? t('agents/signIn/step') : t('agents/signIn/stepUserCode')}</span>
        {mine.userCode === undefined ? null : (
          <div className="web-agent-signin__user-code">
            <code>{mine.userCode}</code>
            <CopyButton text={mine.userCode} label={t('agents/signIn/copyCode')} />
          </div>
        )}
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
