import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables } from '@softov/scena';
import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { COMPOSER_SLOT } from './composer-commands.js';
import type { SlashCommand } from '../agents/words.js';

/** Which composer has the focus, so the `/` list offers that chat's host commands. */
export const COMPOSER_FOCUS = '$/ahp/composerFocus' as BindingPath;

/** One `/` command the host offers for a chat. */
export interface HostCommand {
  /** What the command writes into the box. */
  insert: string;
  label: string;
  detail: string | undefined;
  /** The host's argument hint: `<file>`, `[message]`. */
  hint: string | undefined;
  /** The skill's file, attached when the skill is picked; none for a command. */
  attachment?: MessageAttachment;
}

type Bag = Record<string, unknown>;
const bagOf = (value: unknown): Bag => (typeof value === 'object' && value !== null ? value as Bag : {});
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

/** A `completions` answer for `/` read into commands. An entry with nothing to insert is dropped. */
export function hostCommands(value: unknown): HostCommand[] {
  const items = bagOf(value).items;
  return (Array.isArray(items) ? items : [])
    .map((raw): HostCommand => {
      const item = bagOf(raw);
      const attachment = bagOf(item.attachment);
      const meta = bagOf(attachment._meta);
      const insert = textOf(item.insertText) ?? '';
      if (attachment.type === 'resource' && attachment.displayKind === 'skill') {
        return { insert, label: textOf(attachment.label) ?? insert.trimEnd(), detail: textOf(meta.description), hint: textOf(meta.argumentHint), attachment: item.attachment as MessageAttachment };
      }
      return { insert, label: textOf(meta.command) ?? insert, detail: textOf(meta.description), hint: textOf(meta.argumentHint) };
    })
    .filter((one) => one.insert !== '');
}

/** An agent's skills and commands as `/` commands, for a session the host has not made yet and so cannot be asked about. */
export const agentCommands = (found: readonly SlashCommand[]): HostCommand[] =>
  found.map((one) => ({ insert: `/${one.name}`, label: `/${one.name}`, detail: one.description === '' ? undefined : one.description, hint: undefined }));

/** A chat's host commands in a `/` list (the composer's by default), offered while that composer has the focus. */
export function registerHostCommands(scena: Scena, focus: string, commands: readonly HostCommand[], slot = COMPOSER_SLOT, attach?: (attachment: MessageAttachment) => void): Disposable {
  return combineDisposables(...commands.map((command) => scena.commands.register({
    id: `ahp.composer.host.${focus}.${command.insert}`,
    title: command.hint === undefined ? command.label : `${command.label} ${command.hint}`,
    ...(command.detail === undefined ? {} : { description: command.detail }),
    category: 'Agent',
    shortcut: command.label.startsWith('/') ? command.label : `/${command.label}`,
    slots: [slot],
    when: `${COMPOSER_FOCUS} == "${focus}"`,
    run: (ctx) => {
      ctx.host?.replaceActiveToken(`${command.insert.trimEnd()} `);
      if (command.attachment !== undefined) attach?.(command.attachment);
    },
  })));
}
