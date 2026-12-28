/** Asks for the text (monochrome) form of the character before it. */
const VS_TEXT = '\u{FE0E}';
/** Asks for the emoji (colour) form of the character before it. */
const VS_EMOJI = '\u{FE0F}';

/** Characters that take a text form: pictographs and the older symbol blocks (⏰, ⚙, ★, ...). */
const TEXT_VARIANT_TARGET =
  /[\p{Extended_Pictographic}↔-↪⌚-⌛⏩-⏳①-⓿■-◿☀-➿⬀-⯿]/u;

/** The text in monochrome: every character that has a text form asks for it. */
export function toMonochromeEmoji(input: string): string {
  const chars = Array.from(input);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i] ?? '';
    if (ch === VS_EMOJI) {
      out += VS_TEXT;
      continue;
    }
    out += ch;
    if (ch === VS_TEXT) continue;
    const next = chars[i + 1];
    if (TEXT_VARIANT_TARGET.test(ch) && next !== VS_TEXT && next !== VS_EMOJI) out += VS_TEXT;
  }
  return out;
}

const mono = (emoji: string): string => `${emoji}${VS_TEXT}`;

/** Every glyph the page draws as an icon, in its monochrome form where it has one. */
export const EMOJIcon = {
  // pages: the activity bar and their tabs
  sessions: mono('💬'),
  inbox: mono('📥'),
  flows: mono('🔀'),
  automations: mono('⏰'),
  agents: mono('🤖'),
  host: mono('🖥'),
  computers: mono('💻'),
  tunnels: mono('🚇'),
  clients: mono('📡'),
  bots: mono('👾'),
  users: mono('👤'),
  roles: mono('🛡'),
  teams: mono('👥'),
  members: mono('👥'),
  signIn: mono('🔑'),
  keys: mono('🔐'),
  usage: mono('📊'),
  policies: mono('⚖'),
  settings: mono('⚙'),
  file: mono('📄'),
  markdown: mono('📝'),
  image: mono('🖼'),
  video: mono('🎞'),
  audio: mono('🎵'),
  code: '‹›',
  data: '{}',
  archive: mono('📦'),
  diff: 'Δ',
  log: '☰',
  terminal: '❯',

  // actions
  reload: '↻',
  add: '+',
  apply: '⤓',
  run: mono('▶'),
  pause: mono('⏸'),
  stop: mono('⏹'),
  send: '↑',
  toEnd: '↓',
  trash: mono('🗑'),
  clear: '⊘',
  close: '✕',
  copy: '⧉',
  copyText: '¶',
  more: '⋯',
  callsHidden: '⊘',
  archived: '▤',
  group: '☷',
  sort: '⇅',
  period: '◷',
  filter: '▽',
  records: mono('🧾'),
  tag: mono('🏷'),
  pin: mono('📌'),
  folder: mono('📁'),
  tree: '⊢',
  commit: '⊙',
  pullRequest: '⎇',
  attach: mono('📎'),
  open: mono('📂'),
  upload: mono('⬆'),
  download: mono('⬇'),
  link: mono('🔗'),
  back: '←',
  forward: '→',
  share: '⤴',
  external: '↗',

  // notifications
  bell: mono('🔔'),
  bellOff: mono('🔕'),

  // status and feedback
  check: '✓',
  reopen: '↺',
  collapse: '›',
  wrap: '↵',
  cross: '✕',
  error: mono('✖'),
  warning: mono('⚠'),
  info: mono('ℹ'),
  pending: '◌',
  running: '●',
  waiting: '◐',

  // disclosure carets
  caretRight: '▸',
  caretDown: '▾',

  // composer pills, in a narrow box
  approvals: mono('⛨'),
  model: '✦',
  sandbox: '▣',

  // what a tool call does
  read: '≡',
  search: '⌕',
  edit: '✎',
  // a shared file: read only, the two save modes, and save now
  lock: mono('🔒'),
  liveSave: mono('⚡'),
  manualSave: mono('✍'),
  save: mono('💾'),
  // a file's comments: add one, and send a comment or a reply
  comment: mono('💬'),
  commentSend: '➤',
  subagent: '◈',
  canvas: '▣',
  web: '⊕',
  dot: '•',
  thinking: '∴',

  // layout toggles in the title bar
  panelLeft: mono('◧'),
  panelBottom: mono('⬓'),
  panelRight: mono('◨'),

  // main area layouts
  layoutTabs: '▭',
  layoutGroups: '⊞',
  layoutSplit: '⊟',
  layoutSpatial: '◇',
  layoutStack: '☰',
  layoutSingle: '□',

  // the Manage menu
  language: mono('🌐'),
  theme: mono('🎨'),
  signOut: '⇥',

  // what an agent is customized with
  plugin: mono('🧩'),
  /** The host's own plugins, which 🧩 is not: that is an agent's. */
  hostPlugins: mono('🔣'),
  mcpServer: mono('🔌'),
  /** The tools a session's agent can call. */
  tools: mono('🛠'),
  /** A skill: the Markdown an agent reads to learn a task. */
  skill: mono('🎓'),
  /** The host's connectors; the same plug an agent's MCP server shows. */
  connectors: mono('🔌'),
  receive: mono('📥'),
  action: mono('⚡'),
  interface: mono('🪟'),

  // a usage record: what wrote it, and its tokens
  gateway: '⇄',
  tokensIn: '↑',
  tokensOut: '↓',
  cacheRead: '⟲',
  cacheWrite: '⟳',
};

/**
 * Global action-name -> glyph table, so menus and operations infer consistent
 * monochrome icons from standard action names (`remove`, `close`, `revoke`,
 * `edit`, `assign`, `take-over`, `release`, etc.) without each plugin repeating them.
 */
export const ACTION_ICONS: Readonly<Record<string, string>> = {
  // edit / mutate
  edit: EMOJIcon.edit,
  update: EMOJIcon.edit,
  rename: EMOJIcon.edit,
  configure: EMOJIcon.settings,
  config: EMOJIcon.settings,
  save: EMOJIcon.save,
  apply: EMOJIcon.apply,

  // create / open
  create: EMOJIcon.add,
  new: EMOJIcon.add,
  add: EMOJIcon.add,
  open: EMOJIcon.open,
  view: EMOJIcon.open,
  show: EMOJIcon.open,
  inspect: EMOJIcon.search,

  // destructive / stop / revoke
  remove: EMOJIcon.trash,
  delete: EMOJIcon.trash,
  destroy: EMOJIcon.trash,
  uninstall: EMOJIcon.trash,
  purge: EMOJIcon.trash,
  close: EMOJIcon.close,
  cancel: EMOJIcon.close,
  dismiss: EMOJIcon.close,
  revoke: EMOJIcon.clear,
  disable: EMOJIcon.clear,
  block: EMOJIcon.clear,
  ban: EMOJIcon.clear,
  deny: EMOJIcon.clear,
  'opt-out': EMOJIcon.clear,
  optout: EMOJIcon.clear,

  // lifecycle
  start: EMOJIcon.run,
  run: EMOJIcon.run,
  enable: EMOJIcon.run,
  activate: EMOJIcon.run,
  resume: EMOJIcon.run,
  trigger: EMOJIcon.action,
  execute: EMOJIcon.run,
  stop: EMOJIcon.stop,
  kill: EMOJIcon.stop,
  terminate: EMOJIcon.stop,
  pause: EMOJIcon.pause,
  suspend: EMOJIcon.pause,
  sleep: EMOJIcon.pause,
  restart: EMOJIcon.reload,
  reload: EMOJIcon.reload,
  refresh: EMOJIcon.reload,
  retry: EMOJIcon.reload,
  sync: EMOJIcon.reload,
  reconnect: EMOJIcon.reload,
  reopen: EMOJIcon.reopen,
  reset: EMOJIcon.reopen,
  clear: EMOJIcon.clear,

  // transfer / packages
  install: EMOJIcon.download,
  download: EMOJIcon.download,
  pull: EMOJIcon.download,
  export: EMOJIcon.download,
  upload: EMOJIcon.upload,
  push: EMOJIcon.upload,
  import: EMOJIcon.upload,
  deploy: EMOJIcon.upload,
  publish: EMOJIcon.upload,

  // auth & trust
  login: EMOJIcon.signIn,
  signin: EMOJIcon.signIn,
  'sign-in': EMOJIcon.signIn,
  auth: EMOJIcon.signIn,
  authenticate: EMOJIcon.signIn,
  connect: EMOJIcon.link,
  token: EMOJIcon.keys,
  logout: EMOJIcon.signOut,
  signout: EMOJIcon.signOut,
  'sign-out': EMOJIcon.signOut,
  disconnect: EMOJIcon.signOut,
  verify: EMOJIcon.check,
  unverify: EMOJIcon.clear,
  unblock: EMOJIcon.check,
  check: EMOJIcon.check,
  validate: EMOJIcon.check,
  approve: EMOJIcon.check,
  confirm: EMOJIcon.check,
  accept: EMOJIcon.check,
  test: EMOJIcon.check,

  // messaging / collaboration
  send: EMOJIcon.commentSend,
  'send-template': EMOJIcon.commentSend,
  template: EMOJIcon.markdown,
  reply: EMOJIcon.commentSend,
  message: EMOJIcon.comment,
  assign: EMOJIcon.users,
  reassign: EMOJIcon.users,
  user: EMOJIcon.users,
  contact: EMOJIcon.users,
  bot: EMOJIcon.bots,
  session: EMOJIcon.sessions,
  flow: EMOJIcon.flows,
  transfer: EMOJIcon.forward,
  take: EMOJIcon.forward,
  'take-over': EMOJIcon.forward,
  takeover: EMOJIcon.forward,
  hand: EMOJIcon.forward,
  claim: EMOJIcon.forward,
  release: EMOJIcon.back,
  unassign: EMOJIcon.back,
  handoff: EMOJIcon.back,
  'hand-off': EMOJIcon.back,
  tags: EMOJIcon.tag,
  'set-tags': EMOJIcon.tag,
  tag: EMOJIcon.tag,

  // misc
  pin: EMOJIcon.pin,
  unpin: EMOJIcon.pin,
  copy: EMOJIcon.copy,
  clone: EMOJIcon.copy,
  duplicate: EMOJIcon.copy,
  share: EMOJIcon.share,
  invite: EMOJIcon.share,
  link: EMOJIcon.link,
  lock: EMOJIcon.lock,
  unlock: EMOJIcon.lock,
};

const EMOJI_BY_KEY: Readonly<Record<string, string>> = EMOJIcon;

function normalizeActionSlug(raw: string): string {
  const leaf = raw.includes('/') ? raw.slice(raw.lastIndexOf('/') + 1) : raw;
  return leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function lookupActionIcon(raw: string | undefined): string | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  const slug = normalizeActionSlug(raw);
  if (slug === '') return undefined;
  if (ACTION_ICONS[slug] !== undefined) return ACTION_ICONS[slug];
  const parts = slug.split('-');
  // Try compound pairs first (e.g. "toggle-opt-out" -> "opt-out").
  for (let i = 0; i < parts.length - 1; i++) {
    const pair = `${parts[i]!}-${parts[i + 1]!}`;
    if (ACTION_ICONS[pair] !== undefined) return ACTION_ICONS[pair];
  }
  for (const part of parts) {
    if (ACTION_ICONS[part] !== undefined) return ACTION_ICONS[part];
  }
  return undefined;
}

/** True when `value` is an actual symbol/emoji glyph rather than an ASCII icon name like `"hand"`. */
function isRawGlyph(value: string): boolean {
  if (/[a-zA-Z]/.test(value)) return false;
  return Array.from(value).length <= 4;
}

/**
 * Infer a monochrome icon for an operation/action:
 * 1. Explicit icon (resolved via `EMOJIcon`/`ACTION_ICONS` keys, or accepted directly only if it is a raw glyph — never an unrecognized ASCII word).
 * 2. Action id (e.g. `conversation/close`, `contact/set-tags`, `update`, `revoke`).
 * 3. Action label fallback (e.g. `Take over`, `Remove`).
 */
export function iconForAction(id?: string, label?: string, explicitIcon?: string): string | undefined {
  if (explicitIcon !== undefined && explicitIcon.trim() !== '') {
    const trimmed = explicitIcon.trim();
    if (EMOJI_BY_KEY[trimmed] !== undefined) return EMOJI_BY_KEY[trimmed];
    const fromKey = lookupActionIcon(trimmed);
    if (fromKey !== undefined) return fromKey;
    if (isRawGlyph(trimmed)) return toMonochromeEmoji(trimmed);
  }
  return lookupActionIcon(id) ?? lookupActionIcon(label);
}
