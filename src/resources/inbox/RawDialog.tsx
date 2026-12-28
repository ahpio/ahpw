import { useEffect, useState, type ReactElement } from 'react';
import { hostBridge } from '../../bridges/data.js';
import { Alert, Badge, Column, Modal, Note } from '../../ui/index.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';
import { shortTime } from '../lists/lists.js';
import { rawEntriesOf, rawTextOf, type RawEntry } from './inbox.js';
import './raw-dialog.css';

/** What the dialog holds: the read under way, the entries the host answered, or why it could not read them. */
type Read = { state: 'reading' } | { state: 'read'; entries: RawEntry[] } | { state: 'failed'; error: string };

/** An entry's heading: what it was and which way it went, as the host named them. */
const headingOf = (entry: RawEntry): string => `${entry.event || 'payload'} \u{00B7} ${entry.direction || 'unknown'}`;

/**
 * What a message's platform exchanged for it, as the host kept it: each payload
 * as indented JSON, or as the cut text the host kept, each with its copy. The
 * host answers only a reader who may read the conversation.
 */
export function RawDialog({ host, conversation, messageId, onClose }: {
  host: string;
  conversation: string;
  messageId: string;
  onClose: () => void;
}): ReactElement {
  const [read, setRead] = useState<Read>({ state: 'reading' });

  useEffect(() => {
    let alive = true;
    setRead({ state: 'reading' });
    hostBridge(host).request('x-ahpd/messaging/raw' as never, { conversation, messageId } as never)
      .then((answer) => { if (alive) setRead({ state: 'read', entries: rawEntriesOf(answer) }); })
      .catch((error: unknown) => { if (alive) setRead({ state: 'failed', error: error instanceof Error ? error.message : String(error) }); });
    return () => { alive = false; };
  }, [host, conversation, messageId]);

  // Every entry at once, as the host answered them, for a message with more than one.
  const all = read.state === 'read' && read.entries.length > 1 ? JSON.stringify(read.entries, null, 2) : undefined;

  return (
    <Modal open maximizable width={720} title="Raw" onClose={onClose} {...(all === undefined ? {} : { actions: <CopyButton text={all} label="Copy all" /> })}>
      {read.state === 'reading' ? <PageSpinner label="Reading the raw payload…" /> : null}
      {read.state === 'failed' ? <Alert tone="danger" title="Could not read the raw payload" message={read.error} /> : null}
      {read.state === 'read' && read.entries.length === 0 ? <Note>No raw payload</Note> : null}
      {read.state === 'read' && read.entries.length > 0 ? (
        <Column gap="var(--oo-spacing-md)">
          {read.entries.map((entry, index) => {
            const text = rawTextOf(entry);
            return (
              <section key={index} className="web-inbox-raw__entry">
                <header className="web-inbox-raw__head">
                  <strong>{headingOf(entry)}</strong>
                  {entry.at === '' ? null : <span className="web-inbox-raw__meta">{shortTime(entry.at) ?? entry.at}</span>}
                  {entry.bytes === undefined ? null : <span className="web-inbox-raw__meta">{`${entry.bytes} bytes`}</span>}
                  {entry.cut ? <Badge tone="warning" text="Cut" /> : null}
                  <span className="web-inbox-raw__copy"><CopyButton text={text} /></span>
                </header>
                {entry.cut ? <Note inline>The host kept this payload cut to its size limit, so it is shown as the text it kept.</Note> : null}
                <pre className="web-inbox-raw__pre">{text}</pre>
              </section>
            );
          })}
        </Column>
      ) : null}
    </Modal>
  );
}
