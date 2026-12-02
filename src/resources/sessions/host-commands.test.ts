import { describe, expect, it } from 'vitest';
import type { Command, CommandContext, Scena } from '@softov/scena/types';
import type { MessageAttachment } from '@microsoft/agent-host-protocol';
import { COMPOSER_SLOT } from './composer-commands.js';
import { agentCommands, hostCommands, registerHostCommands, type HostCommand } from './host-commands.js';

const skill = {
  type: 'resource',
  uri: 'file:///skills/ship/SKILL.md',
  label: '/ship',
  displayKind: 'skill',
  _meta: { description: 'Ship the change', argumentHint: '[tag]' },
} as unknown as MessageAttachment;

describe('hostCommands', () => {
  it('reads the command, its description and hint from the attachment meta', () => {
    const answer = {
      items: [
        { insertText: '/compact', attachment: { _meta: { command: '/compact', description: 'Shorten the context', argumentHint: '[focus]' } } },
        { insertText: '/help' },
        { insertText: '' },
      ],
    };
    expect(hostCommands(answer)).toEqual([
      { insert: '/compact', label: '/compact', detail: 'Shorten the context', hint: '[focus]' },
      { insert: '/help', label: '/help', detail: undefined, hint: undefined },
    ]);
  });

  it('reads a skill answered as a resource link, with its description, hint and attachment', () => {
    const answer = {
      items: [
        { insertText: '/ship ', attachment: skill },
        { insertText: '/compact', attachment: { _meta: { command: '/compact', description: 'Shorten the context' } } },
      ],
    };
    expect(hostCommands(answer)).toEqual([
      { insert: '/ship ', label: '/ship', detail: 'Ship the change', hint: '[tag]', attachment: skill },
      { insert: '/compact', label: '/compact', detail: 'Shorten the context', hint: undefined },
    ]);
  });

  it('reads an answer with no items as none', () => {
    expect(hostCommands(undefined)).toEqual([]);
  });
});

describe('registerHostCommands', () => {
  /** Run the one command the registration makes, as the picker does, and report what it wrote and attached. */
  function pick(command: HostCommand): { written: string[]; attached: MessageAttachment[] } {
    const written: string[] = [];
    const attached: MessageAttachment[] = [];
    let registered: Command | undefined;
    const scena = {
      commands: {
        register: (found: Command) => {
          registered = found;
          return { dispose: () => undefined };
        },
      },
    } as unknown as Scena;
    registerHostCommands(scena, 'chat:one', [command], COMPOSER_SLOT, (one) => attached.push(one));
    if (registered === undefined) throw new Error('nothing registered');
    const run = (registered as { run: (ctx: CommandContext) => unknown }).run;
    run({ host: { replaceActiveToken: (text: string) => { written.push(text); } } } as unknown as CommandContext);
    return { written, attached };
  }

  it('writes a skill with one trailing space and attaches its link', () => {
    expect(pick({ insert: '/ship ', label: '/ship', detail: 'Ship the change', hint: '[tag]', attachment: skill }))
      .toEqual({ written: ['/ship '], attached: [skill] });
  });

  it('writes a command with one trailing space and attaches nothing', () => {
    expect(pick({ insert: '/compact', label: '/compact', detail: undefined, hint: undefined }))
      .toEqual({ written: ['/compact '], attached: [] });
  });
});

describe('agentCommands', () => {
  it('writes each skill or command as /name, with its description', () => {
    expect(agentCommands([{ name: 'advisor', description: 'Read tickets' }, { name: 'ship', description: '' }])).toEqual([
      { insert: '/advisor', label: '/advisor', detail: 'Read tickets', hint: undefined },
      { insert: '/ship', label: '/ship', detail: undefined, hint: undefined },
    ]);
  });
});
