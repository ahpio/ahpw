import { ContextMenu } from '@softov/scena/ui';
import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactElement } from 'react';
import { Button } from '../control/Button.js';
import { EMOJIcon } from '../../resources/emojis.js';
import { MessageBox, MessageText } from '../forms/MessageBox.js';
import { AudioPlayer } from './AudioPlayer.js';
import { AudioRecorder, type RecordedAudio } from './AudioRecorder.js';
import { EmojiPicker } from './EmojiPicker.js';
import './ConversationComposer.css';

/** The composer's tools (attach, emoji, record, template): small circles, a little larger than `xs`. */
const TOOL_BOX = { '--button-box': '22px' } as CSSProperties;

export type SupportedMediaKind = 'image' | 'audio' | 'video' | 'document';

export interface ComposerCapabilities {
  reply?: boolean;
  templates?: boolean;
  media?: readonly SupportedMediaKind[];
}

export interface PendingAttachment {
  type: SupportedMediaKind;
  blob: Blob;
  mime: string;
  filename: string;
  previewUrl: string;
  size: number;
}

function inferKind(mime: string, allowed: readonly SupportedMediaKind[]): SupportedMediaKind | null {
  if (mime.startsWith('image/') && allowed.includes('image')) return 'image';
  if (mime.startsWith('audio/') && allowed.includes('audio')) return 'audio';
  if (mime.startsWith('video/') && allowed.includes('video')) return 'video';
  if (allowed.includes('document')) return 'document';
  return null;
}

function acceptString(allowed: readonly SupportedMediaKind[]): string {
  if (allowed.includes('document')) return '*/*';
  const parts: string[] = [];
  if (allowed.includes('image')) parts.push('image/*');
  if (allowed.includes('audio')) parts.push('audio/*');
  if (allowed.includes('video')) parts.push('video/*');
  return parts.join(',');
}

/**
 * Reusable capability-driven conversation composer built on ahpw's `MessageBox`:
 * - Only exposes Attach / Audio Record / Template buttons when supported by the channel's `capabilities`.
 * - Supports drag-and-drop files, clipboard image paste, categorized emoji insertion, and doop-style voice recording.
 */
export function ConversationComposer({
  placeholder,
  disabled = false,
  sending = false,
  windowOpen = true,
  capabilities,
  replyingTo,
  onClearReply,
  onSendText,
  onSendAttachment,
  onOpenTemplate,
  onError,
}: {
  placeholder: string;
  disabled?: boolean;
  sending?: boolean;
  windowOpen?: boolean;
  capabilities: ComposerCapabilities;
  replyingTo?: { author: string; text: string } | null;
  onClearReply?: () => void;
  onSendText: (text: string) => Promise<void> | void;
  onSendAttachment?: (attachment: PendingAttachment, caption: string) => Promise<void> | void;
  onOpenTemplate?: () => void;
  onError?: (message: string) => void;
}): ReactElement {
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [recording, setRecording] = useState(false);
  const [emojiAt, setEmojiAt] = useState<{ x: number; y: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const allowedMedia = capabilities.media ?? [];
  const canAttach = allowedMedia.length > 0 && onSendAttachment !== undefined;
  const canRecordAudio = allowedMedia.includes('audio') && onSendAttachment !== undefined;
  const canTemplate = capabilities.templates === true && onOpenTemplate !== undefined;

  useEffect(() => () => {
    if (attachment !== null) URL.revokeObjectURL(attachment.previewUrl);
  }, [attachment]);

  const setPendingFile = (file: File): void => {
    const kind = inferKind(file.type || 'application/octet-stream', allowedMedia);
    if (kind === null) {
      onError?.(`This channel does not support attaching ${file.type || 'this file type'}.`);
      return;
    }
    if (attachment !== null) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment({
      type: kind,
      blob: file,
      mime: file.type || 'application/octet-stream',
      filename: file.name || `${kind}-${String(Date.now())}`,
      previewUrl: URL.createObjectURL(file),
      size: file.size,
    });
  };

  const clearAttachment = (): void => {
    if (attachment !== null) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
  };

  const submit = async (): Promise<void> => {
    if (disabled || sending) return;
    const text = draft.trim();
    if (attachment !== null && onSendAttachment !== undefined) {
      const current = attachment;
      setAttachment(null);
      setDraft('');
      try {
        await onSendAttachment(current, text);
      } finally {
        URL.revokeObjectURL(current.previewUrl);
      }
      return;
    }
    if (text === '') return;
    setDraft('');
    await onSendText(text);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>): void => {
    if (!canAttach) return;
    const file = [...event.clipboardData.files][0];
    if (file !== undefined) {
      event.preventDefault();
      setPendingFile(file);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setDragOver(false);
    if (!canAttach) return;
    const file = [...event.dataTransfer.files][0];
    if (file !== undefined) setPendingFile(file);
  };

  const insertEmoji = (emoji: string): void => {
    setDraft((prev) => `${prev}${emoji}`);
    setEmojiAt(null);
    textRef.current?.focus();
  };

  const handleRecorded = (audio: RecordedAudio): void => {
    setRecording(false);
    if (attachment !== null) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment({
      type: 'audio',
      blob: audio.blob,
      mime: audio.mime,
      filename: audio.filename,
      previewUrl: URL.createObjectURL(audio.blob),
      size: audio.blob.size,
    });
  };

  if (!windowOpen) {
    return (
      <div className="web-conv-composer">
        <div className="web-conv-composer__inner">
          <div className="web-conv-composer__expired">
            <span>The 24-hour customer service window has expired. Send an approved template to re-open the conversation.</span>
            {canTemplate ? (
              <Button label="Send template" variant="primary" onClick={onOpenTemplate} />
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="web-conv-composer">
      <div className="web-conv-composer__inner">
      {replyingTo ? (
        <div className="web-conv-composer__reply">
          <span>{`Replying to ${replyingTo.author}: "${replyingTo.text.slice(0, 80)}"`}</span>
          <Button variant="tool" shape="icon" size="md" title="Cancel reply" ariaLabel="Cancel reply" onClick={() => onClearReply?.()}>✕</Button>
        </div>
      ) : null}

      {recording ? (
        <AudioRecorder
          onRecorded={handleRecorded}
          onCancel={() => setRecording(false)}
          {...(onError === undefined ? {} : { onError })}
        />
      ) : (
        <MessageBox
          drop={dragOver ? 'attach' : undefined}
          zone={{
            onDragOver: (ev) => {
              if (!canAttach) return;
              ev.preventDefault();
              setDragOver(true);
            },
            onDragLeave: () => setDragOver(false),
            onDrop,
          }}
          top={attachment === null ? undefined : (
            <div className="web-conv-composer__attachment">
              {attachment.type === 'image' ? (
                <img src={attachment.previewUrl} alt={attachment.filename} className="web-conv-composer__thumb" />
              ) : attachment.type === 'audio' ? (
                <AudioPlayer src={attachment.previewUrl} name={attachment.filename} size={attachment.size} seedKey={attachment.filename} />
              ) : (
                <div className="web-conv-composer__att-info">
                  <strong>{attachment.type === 'video' ? '🎬 ' : '📄 '}{attachment.filename}</strong>
                  <span>{` (${(attachment.size / 1024).toFixed(1)} KB)`}</span>
                </div>
              )}
              {attachment.type === 'image' ? (
                <div className="web-conv-composer__att-info">
                  <strong>{attachment.filename}</strong>
                  <div>{`${(attachment.size / 1024).toFixed(1)} KB`}</div>
                </div>
              ) : null}
              <Button variant="tool" shape="round" size="md" title="Remove attachment" ariaLabel="Remove attachment" onClick={clearAttachment}>✕</Button>
            </div>
          )}
          left={(
            <div className="web-conv-composer__tools">
              {canAttach ? (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept={acceptString(allowedMedia)}
                    style={{ display: 'none' }}
                    onChange={(ev) => {
                      const file = ev.target.files?.[0];
                      if (file !== undefined) setPendingFile(file);
                      ev.target.value = '';
                    }}
                  />
                  <Button
                    variant="tool"
                    shape="round"
                    size="xs"
                    style={TOOL_BOX}
                    title="Attach file or image"
                    ariaLabel="Attach file or image"
                    disabled={disabled || sending}
                    onClick={() => fileRef.current?.click()}
                  >📎</Button>
                </>
              ) : null}
              <Button
                variant="tool"
                shape="round"
                size="xs"
                style={TOOL_BOX}
                title="Insert emoji"
                ariaLabel="Insert emoji"
                disabled={disabled || sending}
                onClick={(ev) => { const box = ev.currentTarget.getBoundingClientRect(); setEmojiAt({ x: box.left, y: box.top }); }}
              >☺</Button>
              {canRecordAudio ? (
                <Button
                  variant="tool"
                  shape="round"
                  size="xs"
                  style={TOOL_BOX}
                  title="Record voice message"
                  ariaLabel="Record voice message"
                  disabled={disabled || sending}
                  onClick={() => { setEmojiAt(null); setRecording(true); }}
                >🎤</Button>
              ) : null}
              {canTemplate ? (
                <Button
                  variant="tool"
                  shape="round"
                  size="xs"
                  style={TOOL_BOX}
                  title="Send template"
                  ariaLabel="Send template"
                  disabled={disabled || sending}
                  onClick={onOpenTemplate}
                >📄</Button>
              ) : null}
              {emojiAt === null ? null : (
                <ContextMenu
                  spec={{}}
                  x={emojiAt.x}
                  y={emojiAt.y}
                  onClose={() => setEmojiAt(null)}
                  inline={{ component: <EmojiPicker onSelect={insertEmoji} onClose={() => setEmojiAt(null)} /> }}
                />
              )}
            </div>
          )}
          end={(
            <Button
              variant="filled"
              shape="round"
              size="md"
              title={sending ? 'Sending…' : 'Send'}
              ariaLabel="Send"
              busy={sending}
              disabled={disabled || sending || (draft.trim() === '' && attachment === null)}
              onClick={() => void submit()}
            >{EMOJIcon.send}</Button>
          )}
        >
          <MessageText
            ref={textRef}
            rows={1}
            placeholder={attachment !== null ? 'Add a caption (optional)…' : placeholder}
            value={draft}
            disabled={disabled || sending}
            onChange={(ev) => setDraft(ev.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
          />
        </MessageBox>
      )}

      <div className="web-conv-composer__hint">
        Enter to send · Shift + Enter for a new line
      </div>
      </div>
    </div>
  );
}
