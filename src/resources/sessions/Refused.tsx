import type { ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Alert, Button } from '../../ui/index.js';
import type { Refusal } from '../../bridges/refusals.js';
import { SentAttachments } from './SentAttachments.js';
import type { RefusedMessage } from './refused-message.js';

/**
 * A message the host refused, where its turn would have been: what the person
 * wrote, dimmed, and under it the host's reason in its own words, with Edit,
 * Send again and Dismiss. Nothing of it is in the chat's state; it is this
 * page's alone, as only this page sent it.
 */
export function RefusedMessageView({ shown, onEdit, onAgain, onDismiss }: {
  shown: RefusedMessage;
  onEdit: () => void;
  onAgain: () => void;
  onDismiss: () => void;
}): ReactElement {
  const { t } = useI18n();
  const { message } = shown;
  return (
    <article className="web-turn web-turn--refused">
      {message.text === '' ? null : <div className="web-turn__ask">{message.text}</div>}
      {message.attachments === undefined || message.attachments.length === 0 ? null : (
        <SentAttachments attachments={message.attachments} turn={`refused-${String(shown.refusal.clientSeq)}`} />
      )}
      <Alert tone="danger" title={t(`sessions/refused/${shown.kind}`)} onClose={onDismiss}>
        {shown.refusal.reason}
        {' '}
        <Button variant="link" label={t('sessions/refused/edit')} onClick={onEdit} />
        {' '}
        <Button variant="link" label={t('sessions/refused/again')} onClick={onAgain} />
      </Alert>
    </article>
  );
}

/** Another refused action of this page on the chat or its session, above the composer: which one, and the host's reason as it said it. */
export function RefusedActions({ refusals, onDismiss }: { refusals: readonly Refusal[]; onDismiss: (refusal: Refusal) => void }): ReactElement {
  const { t } = useI18n();
  return (
    <>
      {refusals.map((refusal) => (
        <Alert
          key={`${refusal.channel}\u0000${String(refusal.clientSeq)}`}
          tone="danger"
          title={t('sessions/refused/action', { action: refusal.type })}
          message={refusal.reason}
          onClose={() => onDismiss(refusal)}
        />
      ))}
    </>
  );
}
