import { useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Button, Note, Row } from '../../ui/index.js';
import { hostBridge } from '../../bridges/data.js';

/** Asks the host for the page of turns before the oldest one shown. */
export function OlderTurns({ host, chatUri, cursor, note }: { host: string; chatUri: string; cursor: string; note?: string }): ReactElement {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = (): void => {
    setBusy(true);
    setError(null);
    hostBridge(host).request('fetchTurns', { channel: chatUri, cursor })
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : String(caught)))
      .finally(() => setBusy(false));
  };
  return (
    <Row align="center" justify="center" gap="var(--oo-spacing-sm)">
      <Button label={busy ? t('sessions/chat/loading') : t('sessions/chat/older')} disabled={busy} onClick={load} />
      {note === undefined ? null : <Note inline>{note}</Note>}
      {error === null ? null : <Note inline>{error}</Note>}
    </Row>
  );
}
