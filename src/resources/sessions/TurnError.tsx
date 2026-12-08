import type { ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Alert, Button } from '../../ui/index.js';
import { openSignInPage } from '../agents/sign-in.js';
import { verificationLinkOf } from './turn-error.js';

/**
 * A turn's error: its message, and "Open verification page" when the agent
 * waits on an account's verification and the host named an `https:` page.
 * The page opens in the person's own browser, through `openSignInPage`; the
 * markup never holds it.
 */
export function TurnError({ error }: { error?: { message?: string } }): ReactElement {
  const { t } = useI18n();
  const message = error?.message !== undefined && error.message !== '' ? error.message : t('sessions/tool/agentError');
  const link = verificationLinkOf(error);
  if (link === undefined) return <Alert tone="danger" message={message} />;
  return (
    <Alert tone="danger">
      {message}
      {' '}
      <Button variant="link" label={t('sessions/error/openVerification')} onClick={() => { openSignInPage(link); }} />
    </Alert>
  );
}
