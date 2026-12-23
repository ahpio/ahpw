import { describe, expect, it } from 'vitest';
import type { ActiveTurn, SessionInputRequest, Turn } from '@microsoft/agent-host-protocol';
import { botMarkOf, chatItems, sessionAsks } from './mark.js';

const turn = (text: string, parts: unknown[]): Turn => ({ id: 't1', message: { text }, responseParts: parts } as unknown as Turn);

describe('botMarkOf', () => {
  it('reads the mark a chat session carries, and nothing from a session without one', () => {
    expect(botMarkOf({ 'ahpd.bot': { id: 'backer', name: 'Backer', color: 'teal', labels: ['ops', 3], body: 'cloud', kind: 'direct' } }))
      .toEqual({ bot: 'backer', name: 'Backer', color: 'teal', labels: ['ops'], body: 'cloud', kind: 'direct' });
    expect(botMarkOf({ 'ahpd.bot': { id: 'x' } })).toEqual({ bot: 'x', name: 'x', labels: [], body: 'robot', kind: 'direct' });
    expect(botMarkOf({ bot: 'x', name: 'X' })).toBeUndefined();
    expect(botMarkOf({ git: { branch: 'main' } })).toBeUndefined();
    expect(botMarkOf(undefined)).toBeUndefined();
  });
});

describe('chatItems', () => {
  it('shows what is said, the reply text and files in one bubble, and notices apart; tools stay out', () => {
    expect(chatItems(turn('the report, please', [
      { kind: 'toolCall', toolCall: {} },
      { kind: 'markdown', id: 'm1', content: 'here are the files you asked for' },
      { kind: 'contentRef', uri: 'file:///out/sales-october.pdf', contentType: 'application/pdf' },
      { kind: 'reasoning', content: 'thinking' },
      { kind: 'systemNotification', content: { markdown: 'Backer was paused' } },
      { kind: 'markdown', id: 'm2', content: 'and one more' },
    ]), false)).toEqual([
      { kind: 'said', text: 'the report, please', attachments: [] },
      { kind: 'reply', texts: ['here are the files you asked for'], files: [{ uri: 'file:///out/sales-october.pdf', name: 'sales-october.pdf', contentType: 'application/pdf' }], asks: [] },
      { kind: 'notice', text: 'Backer was paused', tone: 'quiet' },
      { kind: 'reply', texts: ['and one more'], files: [], asks: [] },
    ]);
  });

  it('draws a question and a waiting approval in the bubble, and keeps the other calls out', () => {
    const question = { kind: 'inputRequest', request: { id: 'q1', questions: [] } };
    const approval = { kind: 'toolCall', id: 'c1', toolCall: { toolCallId: 'c1', status: 'pending-confirmation' } };
    expect(chatItems(turn('ask me', [
      { kind: 'toolCall', id: 'w1', toolCall: { toolCallId: 'w1', toolName: 'subagent', status: 'running' } },
      { kind: 'markdown', id: 'm1', content: 'two things first' },
      question,
      approval,
    ]), true)).toEqual([
      { kind: 'said', text: 'ask me', attachments: [] },
      { kind: 'reply', texts: ['two things first'], files: [], asks: [question, approval] },
    ]);
  });

  it('says a finished turn had no reply, but not while it runs', () => {
    expect(chatItems(turn('hi', []), false)).toEqual([{ kind: 'said', text: 'hi', attachments: [] }, { kind: 'noReply' }]);
    expect(chatItems(turn('hi', []), true)).toEqual([{ kind: 'said', text: 'hi', attachments: [] }]);
  });

  it('shows a message that only carries a file, with the file', () => {
    const file = { type: 'embeddedResource', data: 'AA==', contentType: 'image/png', label: 'shot.png' };
    const sent = { id: 't1', message: { text: '', attachments: [file] }, responseParts: [] } as unknown as Turn;
    expect(chatItems(sent, true)).toEqual([{ kind: 'said', text: '', attachments: [file] }]);
  });

  it('shows an error as a red notice', () => {
    expect(chatItems(turn('hi', [{ kind: 'error', error: { message: 'out of credit' } }]), false))
      .toEqual([{ kind: 'said', text: 'hi', attachments: [] }, { kind: 'notice', text: 'out of credit', tone: 'danger' }]);
  });
});

describe('sessionAsks', () => {
  it('surfaces back-chat tool confirmations and questions not already shown on the front turn', () => {
    const backTool = {
      id: 'toolConfirmation:ahp-chat:/back:bt1:tc1',
      kind: 'toolConfirmation',
      chat: 'ahp-chat:/back',
      turnId: 'bt1',
      toolCall: { toolCallId: 'tc1', toolName: 'call_mcp_tool', status: 'pending-confirmation', confirmationTitle: 'MCP Tool' },
    };
    const backQuestion = {
      id: 'chatInput:ahp-chat:/back:q1',
      kind: 'chatInput',
      chat: 'ahp-chat:/back',
      request: { id: 'q1', message: 'Pick one', questions: [] },
    };
    const clientTool = {
      id: 'toolClientExecution:ahp-chat:/back:bt1:tc2',
      kind: 'toolClientExecution',
      chat: 'ahp-chat:/back',
      turnId: 'bt1',
      clientId: 'web',
      toolCall: { toolCallId: 'tc2', status: 'running' },
    };
    const active = { id: 'ft1', message: { text: 'wake' }, responseParts: [] } as unknown as ActiveTurn;

    const asks = sessionAsks([backTool, backQuestion, clientTool] as unknown as SessionInputRequest[], active);
    expect(asks).toHaveLength(2);
    expect(asks[0]).toMatchObject({ id: backTool.id, chat: 'ahp-chat:/back', turnId: 'bt1', part: { kind: 'toolCall', toolCall: { toolCallId: 'tc1' } } });
    expect(asks[1]).toMatchObject({ id: backQuestion.id, chat: 'ahp-chat:/back', turnId: 'ft1', part: { kind: 'inputRequest', request: { id: 'q1' } } });
  });

  it('deduplicates approvals already copied onto the front turn', () => {
    const frontTool = {
      id: 'toolConfirmation:ahp-chat:/front:ft1:tc1',
      kind: 'toolConfirmation',
      chat: 'ahp-chat:/front',
      turnId: 'ft1',
      toolCall: { toolCallId: 'tc1', status: 'pending-confirmation' },
    };
    const backTool = {
      id: 'toolConfirmation:ahp-chat:/back:bt1:tc1',
      kind: 'toolConfirmation',
      chat: 'ahp-chat:/back',
      turnId: 'bt1',
      toolCall: { toolCallId: 'tc1', status: 'pending-confirmation' },
    };
    const active = {
      id: 'ft1',
      message: { text: 'wake' },
      responseParts: [{ kind: 'toolCall', toolCall: { toolCallId: 'tc1', status: 'pending-confirmation' } }],
    } as unknown as ActiveTurn;

    expect(sessionAsks([backTool, frontTool] as unknown as SessionInputRequest[], active)).toEqual([]);
  });
});
