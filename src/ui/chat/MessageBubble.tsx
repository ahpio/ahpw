import { useEffect, useRef, useState, type ReactElement } from 'react';
import { NameMark } from '../../shell/NameMark.js';
import { copyText } from '../control/CopyButton.js';
import { AudioPlayer } from './AudioPlayer.js';
import { EmojiPicker, QuickReactionBar } from './EmojiPicker.js';
import './MessageBubble.css';

export interface BubbleMedia {
  id: string;
  uri?: string;
  type: 'image' | 'audio' | 'video' | 'document' | 'sticker';
  mime: string;
  filename?: string;
  caption?: string;
  size?: number;
  url?: string;
}

export interface BubbleActionItem {
  id: string;
  label: string;
  icon: string;
  active?: boolean;
  danger?: boolean;
  onSelect: () => void;
}

export interface BubbleReaction {
  emoji: string;
  by: string[];
}

export interface MessageBubbleProps {
  id: string;
  direction: 'inbound' | 'outbound';
  authorName: string;
  showAuthor?: boolean;
  text: string;
  timestamp: string;
  status?: string;
  error?: string;
  quote?: { author: string; text: string };
  media?: BubbleMedia;
  mediaUrl?: string;
  mediaLoading?: boolean;
  reactions?: BubbleReaction[];
  favorited?: boolean;
  pinned?: boolean;
  canReact?: boolean;
  actions?: BubbleActionItem[];
  onReact?: (emoji: string) => void;
  /** Optional handler to open the shared session `Gallery` visualizer when an image is clicked. */
  onOpenImage?: () => void;
}

function receiptInfo(status: string | undefined): { glyph: string; label: string; cls: string } | null {
  if (!status) return null;
  if (status === 'read') return { glyph: '✓✓', label: 'Read', cls: 'web-bubble__receipt--read' };
  if (status === 'delivered') return { glyph: '✓✓', label: 'Delivered', cls: '' };
  if (status === 'sent') return { glyph: '✓', label: 'Sent', cls: '' };
  if (status === 'failed') return { glyph: '!', label: 'Failed', cls: 'web-bubble__receipt--failed' };
  return { glyph: '◌', label: status, cls: '' };
}

/**
 * Reusable doop-style chat bubble:
 * - Avatar + author display name OUTSIDE the bubble.
 * - Hover trigger + click/context-click opens a floating action menu + quick reaction pill + expandable emoji picker.
 * - Renders images (with lightbox), waveform audio player, video, and downloadable documents.
 */
export function MessageBubble({
  id,
  direction,
  authorName,
  showAuthor = true,
  text,
  timestamp,
  status,
  error,
  quote,
  media,
  mediaUrl,
  mediaLoading = false,
  reactions = [],
  favorited = false,
  pinned = false,
  canReact = false,
  actions = [],
  onReact,
  onOpenImage,
}: MessageBubbleProps): ReactElement {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (ev: MouseEvent): void => {
      if (wrapRef.current && !wrapRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
        setPickerOpen(false);
      }
    };
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') {
        setMenuOpen(false);
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const outbound = direction === 'outbound';
  const receipt = outbound ? receiptInfo(status) : null;
  const resolvedSrc = mediaUrl ?? media?.url;

  const menuItems: BubbleActionItem[] = [
    ...actions,
    ...(text.trim() !== '' ? [{ id: '_copy', label: 'Copy text', icon: '⧉', onSelect: () => void copyText(text) }] : []),
    ...(resolvedSrc !== undefined && media !== undefined
      ? [{
        id: '_download',
        label: 'Download',
        icon: '⬇',
        onSelect: () => {
          const a = document.createElement('a');
          a.href = resolvedSrc;
          a.download = media.filename ?? `${media.type}-${media.id}`;
          a.click();
        },
      }]
      : []),
  ];
  const hasMenu = canReact || menuItems.length > 0;

  return (
    <article
      className={`web-bubble-row ${outbound ? 'web-bubble-row--out' : 'web-bubble-row--in'}`}
      data-message-id={id}
    >
      {showAuthor ? (
        <div className="web-bubble-author">
          {!outbound ? <NameMark name={authorName} size={26} /> : null}
          <span>{authorName}</span>
        </div>
      ) : null}

      <div ref={wrapRef} className="web-bubble-body-wrap">
        <div
          className={`web-bubble ${pinned ? 'web-bubble--pinned' : ''}`}
          onClick={() => {
            if (!hasMenu) return;
            setMenuOpen((open) => !open);
            setPickerOpen(false);
          }}
          onContextMenu={(ev) => {
            if (!hasMenu) return;
            ev.preventDefault();
            setMenuOpen(true);
            setPickerOpen(false);
          }}
        >
          {hasMenu ? (
            <button
              type="button"
              className={`web-bubble__trigger ${menuOpen ? 'web-bubble__trigger--open' : ''}`}
              aria-label="Message actions"
              title="Message actions"
              onClick={(ev) => {
                ev.stopPropagation();
                setMenuOpen((open) => !open);
                setPickerOpen(false);
              }}
            >
              {menuOpen ? '▴' : '▾'}
            </button>
          ) : null}

          {quote ? (
            <div className="web-bubble__quote">
              <strong>{quote.author}</strong>{`: ${quote.text.slice(0, 90)}`}
            </div>
          ) : null}

          {media !== undefined ? (
            <div className="web-bubble__media">
              {mediaLoading && resolvedSrc === undefined ? (
                <div className="web-bubble__media-loading">{`Loading ${media.type}…`}</div>
              ) : (media.type === 'image' || media.type === 'sticker') && resolvedSrc !== undefined ? (
                <img
                  src={resolvedSrc}
                  alt={media.caption ?? media.filename ?? media.type}
                  className="web-bubble__img"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onOpenImage?.();
                  }}
                />
              ) : media.type === 'audio' && resolvedSrc !== undefined ? (
                <AudioPlayer
                  src={resolvedSrc}
                  {...(media.filename === undefined ? {} : { name: media.filename })}
                  {...(media.size === undefined ? {} : { size: media.size })}
                  seedKey={media.id}
                />
              ) : media.type === 'video' && resolvedSrc !== undefined ? (
                <video src={resolvedSrc} controls className="web-bubble__video" onClick={(ev) => ev.stopPropagation()} />
              ) : (
                <a
                  href={resolvedSrc ?? '#'}
                  download={media.filename ?? media.id}
                  className="web-bubble__doc"
                  onClick={(ev) => ev.stopPropagation()}
                >
                  <span>📄</span>
                  <span>{media.filename ?? media.caption ?? `${media.type} (${media.mime})`}</span>
                  {media.size !== undefined ? <span>{`(${(media.size / 1024).toFixed(1)} KB)`}</span> : null}
                </a>
              )}
            </div>
          ) : null}

          {text !== '' ? <div className="web-bubble__text">{text}</div> : null}
          {error ? <div className="web-bubble__error">{error}</div> : null}

          <div className="web-bubble__foot">
            {pinned ? <span title="Pinned">📌</span> : null}
            {favorited ? <span title="Favorited" style={{ color: 'var(--oo-warning, #f59e0b)' }}>★</span> : null}
            <span>{timestamp}</span>
            {receipt ? <span className={receipt.cls} title={receipt.label}>{receipt.glyph}</span> : null}
          </div>
        </div>

        {menuOpen ? (
          <div className="web-bubble__popover" onClick={(ev) => ev.stopPropagation()}>
            {canReact && onReact !== undefined ? (
              pickerOpen ? (
                <EmojiPicker
                  onClose={() => setPickerOpen(false)}
                  onSelect={(emoji) => {
                    onReact(emoji);
                    setPickerOpen(false);
                    setMenuOpen(false);
                  }}
                />
              ) : (
                <QuickReactionBar
                  onSelect={(emoji) => {
                    onReact(emoji);
                    setMenuOpen(false);
                  }}
                  onMore={() => setPickerOpen(true)}
                />
              )
            ) : null}

            {!pickerOpen && menuItems.length > 0 ? (
              <div className="web-bubble__menu" role="menu">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className={`web-bubble__menu-item ${item.active ? 'web-bubble__menu-item--active' : ''} ${item.danger ? 'web-bubble__menu-item--danger' : ''}`}
                    onClick={() => {
                      setMenuOpen(false);
                      setPickerOpen(false);
                      item.onSelect();
                    }}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {reactions.length > 0 ? (
          <div className="web-bubble__reactions">
            {reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                className="web-bubble__reaction-chip"
                title={r.by.join(', ')}
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (canReact && onReact !== undefined) onReact(r.emoji);
                }}
              >
                <span>{r.emoji}</span>
                <span>{r.by.length}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
