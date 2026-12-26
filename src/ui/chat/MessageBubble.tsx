import { useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import type { PickerAction } from '@softov/scena/types';
import { ContextMenu } from '@softov/scena/ui';
import { NameMark } from '../../shell/NameMark.js';
import { Button } from '../control/Button.js';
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
  /** The author's figure beside their name, such as a bot's; a letter mark is drawn without one. */
  avatar?: ReactNode;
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
 * - Hover trigger + click/context-click opens the shared `ContextMenu`: the quick reactions on top, the actions below,
 *   and the full emoji picker in the same popup when asked for.
 * - Renders images (with lightbox), waveform audio player, video, and downloadable documents.
 */
export function MessageBubble({
  id,
  direction,
  authorName,
  showAuthor = true,
  avatar,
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
  const [menu, setMenu] = useState<{ x: number; y: number; picker: boolean } | null>(null);
  const openAt = (x: number, y: number): void => setMenu({ x, y, picker: false });

  const outbound = direction === 'outbound';
  // The author's own figure where there is one; a letter mark stands for whoever wrote in.
  const mark = avatar ?? (direction === 'inbound' ? <NameMark name={authorName} size={26} /> : null);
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
  const react = canReact ? onReact : undefined;
  const menuActions: PickerAction[] = menuItems.map((item) => ({
    title: item.label,
    icon: item.icon,
    ...(item.active ? { active: true } : {}),
    ...(item.danger ? { group: 'more' } : {}),
    onSelect: () => item.onSelect(),
  }));

  return (
    <article
      className={`web-bubble-row ${outbound ? 'web-bubble-row--out' : 'web-bubble-row--in'}`}
      data-message-id={id}
    >
      {showAuthor ? (
        <div className="web-bubble-author">
          {outbound ? null : mark}
          <span>{authorName}</span>
          {outbound ? mark : null}
        </div>
      ) : null}

      <div className="web-bubble-body-wrap">
        <div
          className={`web-bubble ${pinned ? 'web-bubble--pinned' : ''}`}
          onClick={(ev) => {
            if (hasMenu) openAt(ev.clientX, ev.clientY);
          }}
          onContextMenu={(ev) => {
            if (!hasMenu) return;
            ev.preventDefault();
            openAt(ev.clientX, ev.clientY);
          }}
        >
          {hasMenu ? (
            <span className={`web-bubble__trigger ${menu !== null ? 'web-bubble__trigger--open' : ''}`}>
              <Button
                variant="tool"
                shape="round"
                size="sm"
                title="Message actions"
                ariaLabel="Message actions"
                hasPopup="menu"
                expanded={menu !== null}
                onClick={(ev: MouseEvent<HTMLButtonElement>) => {
                  ev.stopPropagation();
                  const box = ev.currentTarget.getBoundingClientRect();
                  openAt(box.left, box.bottom);
                }}
              >
                {'\u{25BE}'}
              </Button>
            </span>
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
            {favorited ? <span title="Favorited" className="web-bubble__favorite">★</span> : null}
            <span>{timestamp}</span>
            {receipt ? <span className={receipt.cls} title={receipt.label}>{receipt.glyph}</span> : null}
          </div>
        </div>

        {menu === null ? null : menu.picker && react !== undefined ? (
          <ContextMenu
            key="picker"
            spec={{}}
            x={menu.x}
            y={menu.y}
            onClose={() => setMenu(null)}
            inline={{
              component: (
                <EmojiPicker
                  onClose={() => setMenu(null)}
                  onSelect={(emoji) => {
                    react(emoji);
                    setMenu(null);
                  }}
                />
              ),
            }}
          />
        ) : (
          <ContextMenu
            key="menu"
            spec={{
              items: menuActions,
              ...(react === undefined ? {} : {
                customHeader: (host) => (
                  <QuickReactionBar
                    onSelect={(emoji) => {
                      host.closeMenu();
                      react(emoji);
                    }}
                    onMore={() => setMenu({ ...menu, picker: true })}
                  />
                ),
              }),
            }}
            x={menu.x}
            y={menu.y}
            onClose={() => setMenu(null)}
          />
        )}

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
