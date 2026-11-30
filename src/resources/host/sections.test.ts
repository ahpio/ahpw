import { describe, expect, it } from 'vitest';
import { interfaceGroups, settingsGroups } from './sections.js';
import { uiSettings } from '../../shell/ui-settings/settings.js';
import { toolSettings } from '../agent-tools/registry.js';

const schema = (keys: string[]) => ({ type: 'object' as const, properties: Object.fromEntries(keys.map((key) => [key, { type: 'string' as const }])) });

/** The keys a test daemon at ahpd ec8d1b2b0 sent, besides its plugins. */
const HOST_KEYS = [
  'http.proxy', 'http.proxyKerberosServicePrincipal', 'http.noProxy', 'disableRepoInfoTelemetry', 'telemetryLevel', 'editTelemetryEnabled',
  'sessionSyncEnabled', 'codexAgentEnabled', 'terminalAutoApproveEnabled', 'globalAutoApproveEnabled', 'permissions', 'autoApprovePolicyRestricted',
  'autoReplyEnabled', 'systemProxyEnabled', 'githubMcpServerEnabled', 'mcpToolRoutingEnabled', 'mcpConnectorsEnabled', 'markdownPlanRichLinksEnabled',
  'workspaceSnapshotEnabled', 'agentOrchestrationLimits', 'artifactTools', 'artifactIntegrations', 'canvasesEnabled', 'enableCustomTerminalTool',
  'shellAuthentication', 'diagnosticTiming', 'autoAttachPullRequests', 'overlapProviderPreparation', 'keepAwakeWhileWorking', 'sessionModelOptions',
  'chatResources', 'hooksEnabled', 'mcpSkillsEnabled', 'mcpSkillsServerApprovals', 'extensionPermissionApprovals', 'mcpGalleryServiceUrl',
  'browserUseEnabled', 'assistedApprovalInstructions', 'sessionCatalogEnabled', 'showExternalSessions', 'autoArchiveMergedSessionsAfterDays',
  'autoDeleteArchivedMergedSessionsAfterDays', 'copilotMultiRootEnabled', 'claudeMultiRootEnabled', 'codexMultiRootEnabled', 'editAutoApprovePatterns',
  'terminalAutoApproveRules', 'agentMerge.enabled', 'agentMerge.addressReviews', 'agentMerge.fixCI', 'agentMerge.resolveConflicts',
  'agentMerge.mergePullRequest', 'agentMerge.mergeMethod', 'agentMerge.replyAttribution', 'automationsEnabled', 'automationRunTimeoutMinutes',
  'chatMoves.enabled', 'multipleChatProviders.enabled', 'defaultShell', 'defaultAgent', 'workspaceTrust', 'ahpd.restartNeeded', 'changeWords',
  'clientQueueBytes', 'replayBytes', 'paths', 'port', 'host', 'httpApi', 'modelApi', 'routes', 'modelGateway', 'updateCheck', 'advancedTools',
  'sessionTools', 'sessionToolsProviders', 'closedChats', 'unofferedModel', 'workspacelessFolder', 'rootOwner', 'turnSenders', 'steerReadBack',
  'backendBackgroundWork', 'agentOrchestrationLimitsScope', 'archiveDirtyWorktree', 'pullRequestLookup', 'wire', 'mcpServers',
  'silentClients', 'agentOffSessions',
];

const keysOf = (groups: ReturnType<typeof settingsGroups>): string[] => groups.flatMap((group) => group.sections.flatMap((section) => section.keys));

describe('settingsGroups', () => {
  it('groups the host keys by subject, with Plugins last', () => {
    expect(settingsGroups(schema([])).map((group) => group.id)).toEqual([
      'general', 'sessions', 'chats', 'agents', 'approvals', 'tools', 'mcp', 'pullRequests', 'automations', 'network', 'diagnostics', 'plugins',
    ]);
  });

  it('puts each key the host sends in exactly one section', () => {
    expect(HOST_KEYS).toHaveLength(90);
    const named = keysOf(settingsGroups(schema(HOST_KEYS)));
    for (const key of HOST_KEYS) expect(named.filter((one) => one === key), key).toHaveLength(1);
  });

  it('names a key only once across every section', () => {
    const named = keysOf(settingsGroups(schema([])));
    expect(new Set(named).size).toBe(named.length);
  });

  it('puts a key a VS Code window pushes beside the host keys of its subject', () => {
    const approvals = settingsGroups(schema([])).find((group) => group.id === 'approvals');
    expect(approvals?.sections.find((section) => section.id === 'permissions')?.keys).toEqual(
      ['permissions', 'globalAutoApproveEnabled', 'autoApprovePolicyRestricted', 'autoReplyEnabled', 'assistedApprovalInstructions'],
    );
  });

  it('keeps http, the name httpApi had before ahpd 0.13, in the Listener section', () => {
    const network = settingsGroups(schema([])).find((group) => group.id === 'network');
    expect(network?.sections.find((section) => section.id === 'listener')?.keys).toContain('http');
  });

  it('gives each plugin key a section of its own, titled by its id', () => {
    const plugins = settingsGroups(schema(['port', 'plugins.@ahpd/agent-claude', 'plugins.bot'])).find((group) => group.id === 'plugins');
    expect(plugins?.sections.map((section) => [section.id, section.title, section.keys])).toEqual([
      ['plugins.@ahpd/agent-claude', '@ahpd/agent-claude', ['plugins.@ahpd/agent-claude']],
      ['plugins.bot', 'bot', ['plugins.bot']],
    ]);
  });

  it('titles the groups and sections in the reader language', () => {
    const groups = settingsGroups(schema([]));
    expect(groups.map((group) => group.title).slice(0, 3)).toEqual(['General', 'Sessions', 'Chats']);
    expect(groups.find((group) => group.id === 'mcp')?.sections.map((section) => section.title)).toEqual(['Servers', 'Routing', 'Skills']);
  });

  it('leaves a key it does not know to the view, which lists it under Other', () => {
    expect(keysOf(settingsGroups(schema(['somethingNew'])))).not.toContain('somethingNew');
  });

  it('keeps the UI settings out of the host groups, for the Interface tab', () => {
    expect(keysOf(settingsGroups(schema([]))).some((key) => key.startsWith('ui.'))).toBe(false);
  });
});

describe('interfaceGroups', () => {
  it('groups the browser settings by the subjects of the Host tab, then Files, Bots and Tools', () => {
    expect(interfaceGroups().map((group) => [group.id, group.title])).toEqual([
      ['general', 'General'], ['sessions', 'Sessions'], ['files', 'Files'], ['bots', 'Bots'], ['tools', 'Tools'],
    ]);
  });

  it('puts every browser setting and agent tool in exactly one section', () => {
    const named = keysOf(interfaceGroups());
    for (const key of [...uiSettings().map((one) => one.key), ...toolSettings().map((one) => one.key)]) {
      expect(named.filter((one) => one === key), key).toHaveLength(1);
    }
  });
});
