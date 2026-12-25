import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Button } from '../control/Button.js';
import { TextField } from '../control/TextField.js';
import './EmojiPicker.css';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉', '🙏', '👀'] as const;

interface EmojiCategory {
  id: string;
  icon: string;
  name: string;
  keywords: string;
  emojis: readonly string[];
}

const EMOJI_CATEGORIES: readonly EmojiCategory[] = [
  {
    id: 'smileys',
    icon: '😀',
    name: 'Smileys & Emotion',
    keywords: 'smile happy laugh sad cry love angry wink cool',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥲', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😋', '😛', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😮', '😲', '😴', '🤤', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕'],
  },
  {
    id: 'people',
    icon: '👋',
    name: 'People & Gestures',
    keywords: 'hand wave ok thumbs up down clap pray muscle eyes',
    emojis: ['👋', '🤚', '✋', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💪', '👀', '🧠', '🫶', '🫡', '🫰'],
  },
  {
    id: 'nature',
    icon: '🐶',
    name: 'Animals & Nature',
    keywords: 'dog cat animal nature fire star sun moon flower',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🦆', '🦉', '🐺', '🦄', '🐝', '🦋', '🐢', '🐙', '🐬', '🐳', '🦈', '🐾', '🔥', '✨', '⭐', '🌟', '⚡', '🌈', '☀️', '🌙', '🌸', '🌹', '🌻', '🍀', '🌳'],
  },
  {
    id: 'food',
    icon: '🍕',
    name: 'Food & Drink',
    keywords: 'food drink coffee pizza burger cake beer wine',
    emojis: ['🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍑', '🥑', '🌽', '🥕', '🍞', '🥐', '🧀', '🥚', '🥓', '🍔', '🍟', '🍕', '🌮', '🌯', '🥗', '🍝', '🍜', '🍣', '🍩', '🍪', '🎂', '🍰', '🍫', '🍿', '☕️', '🍵', '🧃', '🍺', '🍻', '🥂', '🍷', '🍹', '🍾'],
  },
  {
    id: 'activities',
    icon: '🎉',
    name: 'Celebration & Activities',
    keywords: 'party celebrate trophy sport game music rocket',
    emojis: ['🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🎯', '🎮', '🎲', '🎸', '🎵', '🎶', '⚽️', '🏀', '🏈', '⚾️', '🎾', '🚀', '✈️', '🚗', '🏠', '🏢'],
  },
  {
    id: 'objects',
    icon: '💡',
    name: 'Objects & Work',
    keywords: 'phone laptop mail calendar clock lock key bulb memo check',
    emojis: ['📱', '💻', '⌨️', '🖥', '📷', '🎥', '🎙', '🎧', '💡', '🔋', '🔌', '📎', '📌', '📝', '📄', '📁', '📅', '⏰', '🔔', '🔒', '🔑', '🛠️', '📦', '💰', '💳', '🧾', '📊', '📈'],
  },
  {
    id: 'symbols',
    icon: '❤️',
    name: 'Hearts & Symbols',
    keywords: 'heart love check cross warning question info flag',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💖', '💯', '✅', '❌', '⚠️', '❗️', '❓', '✔️', '➕', '➖', '🔁', '🇺🇸', '🇧🇷', '🇬🇧', '🇪🇸', '🇵🇹', '🇯🇵'],
  },
];

/** Floating doop-style quick reaction pill with `+` trigger for the full emoji picker. */
export function QuickReactionBar({
  onSelect,
  onMore,
  emojis = QUICK_REACTIONS,
}: {
  onSelect: (emoji: string) => void;
  onMore: () => void;
  emojis?: readonly string[];
}): ReactElement {
  return (
    <div className="web-reaction-pill" role="toolbar" aria-label="Quick reactions" onClick={(e) => e.stopPropagation()}>
      {emojis.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className="web-reaction-pill__btn"
          title={`React ${emoji}`}
          onClick={(e) => { e.stopPropagation(); onSelect(emoji); }}
        >
          {emoji}
        </button>
      ))}
      <button
        type="button"
        className="web-reaction-pill__btn web-reaction-pill__more"
        title="More reactions"
        aria-label="More reactions"
        onClick={(e) => { e.stopPropagation(); onMore(); }}
      >
        +
      </button>
    </div>
  );
}

/** Reusable categorized emoji picker popover (used by both reaction menu and composer). */
export function EmojiPicker({
  onSelect,
  onClose,
}: {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}): ReactElement {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('all');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector('input')?.focus(); }, []);

  const categories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EMOJI_CATEGORIES.filter((cat) => {
      if (activeCat !== 'all' && cat.id !== activeCat) return false;
      if (q === '') return true;
      return cat.name.toLowerCase().includes(q) || cat.keywords.includes(q) || cat.emojis.some((e) => e.includes(q));
    });
  }, [search, activeCat]);

  return (
    <div ref={box} className="web-emoji-picker" role="dialog" aria-label="Emoji picker" onClick={(e) => e.stopPropagation()}>
      <div className="web-emoji-picker__head">
        <div className="web-emoji-picker__search">
          <TextField
            placeholder="Filter category (smile, heart, hand, food…)"
            value={search}
            onChange={setSearch}
          />
        </div>
        <Button variant="tool" shape="icon" size="md" title="Close emoji picker" ariaLabel="Close emoji picker" onClick={onClose}>✕</Button>
      </div>
      <div className="web-emoji-picker__tabs" role="tablist">
        <button
          type="button"
          className="web-emoji-picker__tab"
          aria-pressed={activeCat === 'all'}
          title="All"
          onClick={() => setActiveCat('all')}
        >
          ✦
        </button>
        {EMOJI_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className="web-emoji-picker__tab"
            aria-pressed={activeCat === cat.id}
            title={cat.name}
            onClick={() => setActiveCat(cat.id)}
          >
            {cat.icon}
          </button>
        ))}
      </div>
      <div className="web-emoji-picker__body">
        {categories.map((cat) => (
          <div key={cat.id} className="web-emoji-picker__cat">
            <div className="web-emoji-picker__cat-label">{cat.name}</div>
            <div className="web-emoji-picker__grid">
              {cat.emojis.map((emoji, idx) => (
                <button
                  key={`${cat.id}-${String(idx)}`}
                  type="button"
                  className="web-emoji-picker__cell"
                  onClick={(e) => { e.stopPropagation(); onSelect(emoji); }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
