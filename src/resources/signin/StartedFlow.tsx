import { type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Button, Link, Note, PageActions, TextField } from '../../ui/index.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import '../connectors/signin.css';

/**
 * A sign-in the host started, as a person sees it while it waits.
 *
 * Two shapes, one for each way a sign-in ends. A device sign-in shows the page
 * and the code to type there, and waits for the approval. A pasted sign-in
 * shows the page and a field for the code it shows. Connectors and agents draw
 * it the same way, from the same words.
 */
export function StartedFlow({ flow, url, code, message, heading, busy, pasted, onPasted, onFinish, onCancel }: {
  /** `device` waits for the approval; `code` takes a pasted code. */
  flow: 'device' | 'code';
  /** The page to sign in on; empty when there is nothing to open, as for an agent that is signed in already. */
  url: string;
  /** The one-time code to type on the page, for a device sign-in. */
  code?: string;
  /** What the vendor said to do, when there is no code to show on its own. */
  message?: string;
  /** A label above the step, when the dialog does not title it already. */
  heading?: string;
  busy: boolean;
  /** The pasted code, for a `code` flow. */
  pasted: string;
  onPasted: (value: string) => void;
  onFinish: () => void;
  onCancel: () => void;
}): ReactElement {
  const { t } = useI18n();
  if (flow === 'device') {
    return (
      <>
        {heading === undefined ? null : <span className="web-connector-form__label">{heading}</span>}
        <Note>
          {code === undefined && message !== undefined ? message : t('connectors/signIn/device')}
          {url === '' ? null : (
            <>
              {' '}
              <Link href={url} external>{t('connectors/signIn/openPage')}</Link>{' '}
              <CopyButton text={url} label={t('connectors/signIn/copyLink')} />
            </>
          )}
        </Note>
        {code === undefined ? null : (
          <div className="web-connector-form__device-code">
            <code>{code}</code>
            <CopyButton text={code} label={t('connectors/signIn/copyCode')} />
          </div>
        )}
        <Note>{t('connectors/signIn/waiting')}</Note>
        <PageActions>
          <Button label={t('connectors/signIn/cancel')} onClick={onCancel} />
        </PageActions>
      </>
    );
  }
  return (
    <>
      {heading === undefined ? null : <span className="web-connector-form__label">{heading}</span>}
      <Note>
        {t('connectors/signIn/step')}{' '}
        <Link href={url} external>{t('connectors/signIn/openAgain')}</Link>{' '}
        <CopyButton text={url} label={t('connectors/signIn/copyLink')} />
      </Note>
      <TextField label={t('connectors/signIn/code')} type="password" value={pasted} disabled={busy} onChange={onPasted} />
      <PageActions>
        <Button label={t('connectors/signIn/finish')} variant="primary" disabled={pasted === '' || busy} onClick={onFinish} />
        <Button label={t('connectors/signIn/cancel')} disabled={busy} onClick={onCancel} />
      </PageActions>
    </>
  );
}
