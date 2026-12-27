import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Alert, Button, CheckBox, Link, Note, PageActions, Row, TextField } from '../../ui/index.js';
import { awaitSignIn, finishSignIn, startSignIn, type ConnectorRow, type ConnectorWanted, type SignInRow, type SignInStarted } from '../../bridges/connectors.js';
import { hostSaid } from '../../bridges/said.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import { ALERT_LEVELS } from '../../shell/view/AlertList.js';
import { signedInOf } from './form.js';
import { openSite } from '../../shell/sites/index.js';
import './signin.css';
import './sign-in-step.css';

/**
 * The sign-in under an adapter's fields: a button labelled by the host, then a
 * step that depends on the flow. A pasted sign-in opens the provider's page and
 * takes the code it shows. A device sign-in shows the code the host answered,
 * for the person to type on the provider's page, and waits for the approval.
 * Once it finishes, or when a made connector holds a device sign-in, the step
 * says who it is signed in as and the last check, and offers to sign in again.
 * The code and the started sign-in live only in this component's state, and
 * are cleared when the step ends, however it ends.
 */
export function SignInStep({ host, signIn, held, provider, wanted, begin, disabled, byHand, onByHand, onDone, autoStart }: {
  host: string;
  signIn: SignInRow;
  /** The made connector as the host lists it now; absent on a new form. */
  held?: ConnectorRow;
  /** What the done step names as the provider: the adapter's title. */
  provider: string;
  /** The put the sign-in finishes as, with the config from `configForSignIn`; unused with `begin`. */
  wanted?: ConnectorWanted;
  /** How the sign-in starts, when not from `wanted`: a connector's own Sign in starts it from its record. */
  begin?: () => Promise<SignInStarted>;
  disabled: boolean;
  /** Whether the fields a device sign-in fills are drawn, for a person to type them. */
  byHand: boolean;
  /** Absent, the step offers no typing by hand: a dialog that only signs in has no fields to type. */
  onByHand?: (on: boolean) => void;
  onDone: (row: ConnectorRow) => void;
  /** Start at once, as a Sign in button that opened this step asked. */
  autoStart?: boolean;
}): ReactElement {
  const { t } = useI18n();
  const [started, setStarted] = useState<SignInStarted | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  /** The connector the last sign-in finished as; null before one finishes. */
  const [signedIn, setSignedIn] = useState<ConnectorRow | null>(null);

  // An answer that comes after the form closed is dropped, so a closed step finishes nothing.
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  // Which sign-in is current. Ending the step moves it, so a device wait that answers after a cancel finishes nothing.
  const attempt = useRef(0);

  const end = (): void => { attempt.current += 1; setStarted(null); setCode(''); setBusy(false); };

  const finished = (row: ConnectorRow): void => { end(); setSignedIn(row); onDone(row); };

  // What the host lists wins over what the sign-in answered, since a later check changes it.
  const row = held ?? signedIn ?? undefined;
  const kept = row === undefined ? undefined : signedInOf(row.config, signIn);
  // The host's alert on the last check; it is gone once a check passes.
  const check = row?.alerts?.find((alert) => alert.ref === 'check');
  const failed = (caught: unknown): void => { end(); setFailure(hostSaid(caught)); };

  const start = (): void => {
    const mine = attempt.current;
    setBusy(true);
    setFailure(null);
    (begin ?? (() => startSignIn(host, wanted ?? ({} as ConnectorWanted))))().then(
      (next) => {
        if (!live.current || attempt.current !== mine) return;
        setBusy(false);
        setStarted(next);
        if (next.flow === 'code') {
          void openSite(next.url, 'noopener');
          return;
        }
        awaitSignIn(host, next.state, Date.now() + next.expires * 1000).then(
          (row) => { if (live.current && attempt.current === mine) finished(row); },
          (caught: unknown) => { if (live.current && attempt.current === mine) failed(caught); },
        );
      },
      (caught: unknown) => { if (live.current && attempt.current === mine) failed(caught); },
    );
  };

  // A step opened by a Sign in button starts once, as the button asked.
  const auto = useRef(autoStart === true);
  useEffect(() => {
    if (!auto.current) return;
    auto.current = false;
    start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (): void => {
    if (started === null) return;
    const mine = attempt.current;
    setBusy(true);
    finishSignIn(host, started.state, code).then(
      (row) => { if (live.current && attempt.current === mine) finished(row); },
      (caught: unknown) => { if (live.current && attempt.current === mine) failed(caught); },
    );
  };

  return (
    <div className="web-connector-form__signin">
      {check === undefined ? null : <Alert tone={ALERT_LEVELS.find(([level]) => level === check.level)?.[1] ?? 'info'} message={check.text} />}
      {started === null && (signedIn !== null || kept !== undefined) ? (
        <>
          <p className="web-connector-form__signed-in">{kept?.account === undefined ? t('connectors/signIn/with', { provider }) : t('connectors/signIn/as', { account: kept.account })}</p>
          <Row gap={0}>
            <Button label={t('connectors/signIn/again')} disabled={disabled || busy} onClick={start} />
          </Row>
          {signIn.flow === 'device' && onByHand !== undefined ? <CheckBox label={t('connectors/signIn/byHand')} value={byHand} onChange={onByHand} /> : null}
        </>
      ) : started === null ? (
        <>
          <Row gap={0}>
            <Button label={signIn.title} disabled={disabled || busy} onClick={start} />
          </Row>
          {signIn.flow === 'device'
            ? (onByHand === undefined ? null : <CheckBox label={t('connectors/signIn/byHand')} value={byHand} onChange={onByHand} />)
            : (onByHand === undefined && begin !== undefined ? null : <Note>{t('connectors/signIn/orType')}</Note>)}
        </>
      ) : started.flow === 'device' ? (
        <>
          {/* A dialog that only signs in is titled with it already. */}
          {begin === undefined ? <span className="web-connector-form__label">{signIn.title}</span> : null}
          <Note>
            {t('connectors/signIn/device')}{' '}
            <Link href={started.url} external>{t('connectors/signIn/openPage')}</Link>{' '}
            <CopyButton text={started.url} label={t('connectors/signIn/copyLink')} />
          </Note>
          <div className="web-connector-form__device-code">
            <code>{started.code}</code>
            <CopyButton text={started.code} label={t('connectors/signIn/copyCode')} />
          </div>
          <Note>{t('connectors/signIn/waiting')}</Note>
          <PageActions>
            <Button label={t('connectors/signIn/cancel')} onClick={end} />
          </PageActions>
        </>
      ) : (
        <>
          {/* A dialog that only signs in is titled with it already. */}
          {begin === undefined ? <span className="web-connector-form__label">{signIn.title}</span> : null}
          <Note>
            {t('connectors/signIn/step')}{' '}
            <Link href={started.url} external>{t('connectors/signIn/openAgain')}</Link>
          </Note>
          <TextField label={t('connectors/signIn/code')} type="password" value={code} disabled={busy} onChange={setCode} />
          <PageActions>
            <Button label={t('connectors/signIn/finish')} variant="primary" disabled={code === '' || busy} onClick={finish} />
            <Button label={t('connectors/signIn/cancel')} disabled={busy} onClick={end} />
          </PageActions>
        </>
      )}
      {failure === null ? null : <Alert tone="danger" title={t('connectors/signIn/failed')} message={failure} />}
    </div>
  );
}
