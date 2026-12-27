import { useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useI18n, useStore } from '@softov/scena/react';
import { Button, Modal } from '../../ui/index.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { CONFIRM_REQUEST, settle, type ConfirmButton, type ConfirmRequest } from './confirm.js';
import './confirm.css';

const variantOf = (tone: ConfirmButton['tone']): 'primary' | 'danger' | 'ghost' => (tone === 'primary' || tone === 'danger' ? tone : 'ghost');

/**
 * The open question, over the page. The dialog takes focus, not its confirm
 * button, so Enter cannot answer yes before the question is read. It is drawn
 * at the end of the document when it opens, so it lands over a dialog that was
 * already open, such as a Sign in that opens the provider's page. Escape and a
 * click outside close it unanswered, which `confirm` reads as no.
 *
 * A question `ask` put draws its own buttons, and its URL whole so a person
 * reads where it goes before choosing.
 */
export function ConfirmDialog(): ReactElement | null {
  const request = useStore<ConfirmRequest | null>(CONFIRM_REQUEST);
  if (request === undefined || request === null) return null;
  return createPortal(
    <Modal
      key={request.id}
      open
      alert
      maxWidth={480}
      title={request.title}
      {...(request.body === undefined ? {} : { description: request.body })}
      onClose={() => settle(null)}
      actions={request.buttons === undefined
        ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => settle(false)}>{request.cancelLabel}</Button>
              <Button size="sm" variant={request.tone === 'danger' ? 'danger' : 'primary'} onClick={() => settle(true)}>{request.confirmLabel}</Button>
            </>
          )
        : request.buttons.map((one) => (
            <Button key={one.id} size="sm" variant={variantOf(one.tone)} onClick={() => settle(one.id)}>{one.label}</Button>
          ))}
    >
      {request.link === undefined ? null : <CopiedLink link={request.link} />}
    </Modal>,
    document.body,
  );
}

/** The question's URL, whole, which copies itself on a click and says so. */
function CopiedLink({ link }: { link: string }): ReactElement {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="web-confirm__link"
      title={t('shell/notify/copyLink')}
      onClick={() => { void copyText(link).then((done) => { if (done) setCopied(true); }); }}
    >
      <code>{link}</code>
      <span className="web-confirm__copied" aria-live="polite">{t(copied ? 'shell/notify/linkCopied' : 'shell/notify/copyLink')}</span>
    </button>
  );
}
