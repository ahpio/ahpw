import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { useCloseGuard, useI18n, useScena } from '@softov/scena/react';
import { Button, Note } from '../../ui/index.js';
import CodeEditor from '../editor/CodeEditor.js';
import { useWrap, WrapButton } from './text.js';
import { dropUntitled, holdUntitled, keepUntitled, readUntitled, untitledName, untitledTabKey } from './untitled.js';
import { saveUntitled } from './untitled-save.js';
import type { CloseDetail } from '../../shell/close/question.js';
import './shared-file-page.css';

/** How long typing rests before the text is kept in the browser. */
const KEEP_AFTER_MS = 400;

/** What an untitled tab's page is given: its host and its number, from the mount. */
export interface UntitledPageProps {
  host: string;
  n: number;
}

/**
 * A new file not yet on the host, as VS Code's Untitled. The text is kept in
 * the browser, so a reload brings it back. The first save asks a folder and a
 * name, writes the file, and puts the file's own tab in this one's place.
 */
export default function UntitledPage({ host, n }: UntitledPageProps): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [first] = useState(() => readUntitled(host, n));
  const draft = useRef(first);
  const [empty, setEmpty] = useState(first === '');
  // Whether the browser kept the last text; a text over its quota is not.
  const [kept, setKept] = useState(true);
  const [wrap, setWrap] = useWrap();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saving = useRef(false);

  const keepNow = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setKept(keepUntitled(host, n, draft.current));
  }, [host, n]);

  // A reload or a closed browser tab keeps what waited for a rest; so does this page going.
  useEffect(() => {
    const leave = (): void => { if (timer.current !== undefined) keepNow(); };
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [keepNow]);

  const change = useCallback((text: string) => {
    draft.current = text;
    holdUntitled(host, n, text);
    setEmpty(text === '');
    clearTimeout(timer.current);
    timer.current = setTimeout(keepNow, KEEP_AFTER_MS);
  }, [host, n, keepNow]);

  /** Writes the file on the host; answers its URI, or null when it was not written. */
  const write = useCallback(async (): Promise<string | null> => {
    if (saving.current) return null;
    saving.current = true;
    try {
      keepNow();
      const uri = await saveUntitled(scena, host, draft.current);
      if (uri !== null) dropUntitled(host, n);
      return uri;
    } finally {
      saving.current = false;
    }
  }, [scena, host, n, keepNow]);

  // Save in the tab: the saved file opens, and this tab closes from code, so nothing asks.
  const save = useCallback(() => {
    void write().then((uri) => {
      if (uri === null) return;
      void scena.commands.execute('ahp.openFile', { host, uri });
      scena.surfaces.close(untitledTabKey(host, n));
    });
  }, [scena, host, n, write]);

  // An empty tab loses nothing, so it closes without a question.
  useCloseGuard(() => (draft.current === ''
    ? null
    : { reason: t('files/untitled/unsaved'), detail: { save: async () => (await write()) !== null } satisfies CloseDetail }));

  return (
    <div className="web-file">
      <div className="web-file__head">
        <code>{untitledName(n)}</code>
        {empty ? null : <span className="web-file__dirty" title={t('files/notSaved')}>{t('files/edited')}</span>}
        <WrapButton wrap={wrap} onChange={setWrap} />
        <Button label={t('files/save')} size="sm" variant="primary" disabled={empty} onClick={save} />
      </div>
      {kept ? null : <Note>{t('files/untitled/notKept')}</Note>}
      <div className="web-file__body web-file__body--editor">
        <CodeEditor value={first} language={null} onChange={change} onSave={() => save()} wrap={wrap} onWrapChange={setWrap} />
      </div>
    </div>
  );
}
