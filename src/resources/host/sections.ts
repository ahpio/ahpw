import { translate } from '@softov/scena';
import type { JsonSchemaObject, SchemaFormGroup, SchemaFormSection } from '../../ui/index.js';
import { toolSettings } from '../agent-tools/registry.js';
import { DOCK_KEYS } from '../../shell/dock/settings.js';

/** A section as this file names it: its id, which is also its title's key, and its keys. */
type Named = [id: string, keys: readonly string[]];

/** A group as this file names it: its id, which is also its title's key, and its sections. */
type Grouped = [id: string, sections: readonly Named[]];

/**
 * The host's keys by subject: what the host, the daemon and a VS Code window
 * declare, each where a person looks for what it does.
 */
// `http` is the name `httpApi` had before ahpd 0.13, which an older host still sends.
const HOST: readonly Grouped[] = [
  ['general', [
    ['general', ['paths', 'defaultAgent', 'defaultShell', 'updateCheck', 'ahpd.restartNeeded']],
    ['changeWords', ['changeWords']],
  ]],
  ['sessions', [
    ['newSessions', ['workspacelessFolder', 'rootOwner', 'workspaceSnapshotEnabled', 'keepAwakeWhileWorking']],
    ['sessionList', ['sessionCatalogEnabled', 'showExternalSessions', 'sessionSyncEnabled']],
    ['archive', ['archiveDirtyWorktree', 'autoArchiveMergedSessionsAfterDays', 'autoDeleteArchivedMergedSessionsAfterDays']],
  ]],
  ['chats', [
    ['chats', ['closedChats', 'chatMoves.enabled', 'multipleChatProviders.enabled', 'chatResources', 'markdownPlanRichLinksEnabled']],
    ['turns', ['turnSenders', 'steerReadBack', 'unofferedModel', 'backendBackgroundWork']],
  ]],
  ['agents', [
    ['agents', ['codexAgentEnabled', 'copilotMultiRootEnabled', 'claudeMultiRootEnabled', 'codexMultiRootEnabled', 'overlapProviderPreparation', 'sessionModelOptions', 'agentOffSessions']],
    ['orchestration', ['agentOrchestrationLimits', 'agentOrchestrationLimitsScope']],
  ]],
  ['approvals', [
    ['permissions', ['permissions', 'globalAutoApproveEnabled', 'autoApprovePolicyRestricted', 'autoReplyEnabled', 'assistedApprovalInstructions']],
    ['commandsAndEdits', ['terminalAutoApproveEnabled', 'terminalAutoApproveRules', 'editAutoApprovePatterns']],
    ['trust', ['workspaceTrust', 'extensionPermissionApprovals']],
  ]],
  ['tools', [
    ['sessionTools', ['sessionTools', 'sessionToolsProviders', 'advancedTools']],
    ['terminal', ['enableCustomTerminalTool', 'shellAuthentication']],
    ['features', ['artifactTools', 'artifactIntegrations', 'canvasesEnabled', 'browserUseEnabled', 'hooksEnabled']],
  ]],
  ['mcp', [
    ['mcpServers', ['mcpServers', 'githubMcpServerEnabled', 'mcpGalleryServiceUrl']],
    ['mcpRouting', ['mcpToolRoutingEnabled', 'mcpConnectorsEnabled']],
    ['mcpSkills', ['mcpSkillsEnabled', 'mcpSkillsServerApprovals']],
  ]],
  ['pullRequests', [
    ['pullRequests', ['autoAttachPullRequests', 'pullRequestLookup']],
    ['agentMerge', ['agentMerge.enabled', 'agentMerge.addressReviews', 'agentMerge.fixCI', 'agentMerge.resolveConflicts', 'agentMerge.mergePullRequest', 'agentMerge.mergeMethod', 'agentMerge.replyAttribution']],
  ]],
  ['automations', [
    ['automations', ['automationsEnabled', 'automationRunTimeoutMinutes']],
  ]],
  ['network', [
    ['listener', ['port', 'host', 'httpApi', 'http', 'routes']],
    ['modelApi', ['modelApi', 'modelGateway']],
    ['proxy', ['http.proxy', 'http.proxyKerberosServicePrincipal', 'http.noProxy', 'systemProxyEnabled']],
    ['limits', ['clientQueueBytes', 'replayBytes', 'silentClients']],
  ]],
  ['diagnostics', [
    ['telemetry', ['telemetryLevel', 'editTelemetryEnabled', 'disableRepoInfoTelemetry']],
    ['diagnostics', ['diagnosticTiming', 'wire']],
  ]],
];

/** The browser's own settings, as `shell/ui-settings` lists them, by the subjects of the Host tab where one fits. */
const UI: readonly Grouped[] = [
  ['general', [
    ['appearance', ['ui.theme', 'ui.themeMode']],
    ['language', ['ui.language']],
    ['layout', ['ui.layout', 'ui.leftBar', 'ui.leftBarLabels', 'ui.rightBar', 'ui.rightBarLabels', 'ui.settingsPlace']],
    ['dialogs', ['ui.confirmStyle']],
    ['sound', ['ui.soundTheme', 'ui.soundScope', 'ui.soundVolume']],
    ['notifications', ['ui.wantsAlerts', 'ui.wantsPush', 'ui.notifyHide', 'ui.toastCorner']],
    ['actions', DOCK_KEYS],
  ]],
  ['sessions', [
    ['sessions', ['ui.sessionOpens', 'ui.toolsExpanded', 'ui.sessionMarkdown', 'ui.archivedSessionOpen']],
    ['canvas', ['ui.canvasOpens', 'ui.canvasAutoOpen']],
  ]],
  ['files', [
    ['files', ['ui.fileSaveMode', 'ui.textWrap', 'ui.fileComments', 'ui.customFileOpens']],
  ]],
  ['bots', [
    ['bots', ['ui.botChatOpens']],
  ]],
];

/** A plugin's key: one per plugin, `plugins.<id>`. */
const PLUGIN = 'plugins.';

const group = (id: string, sections: SchemaFormSection[]): SchemaFormGroup => ({ id, title: translate(`host/settings/groups/${id}`), sections });
const section = ([id, keys]: Named): SchemaFormSection => ({ id, title: translate(`host/settings/sections/${id}`), keys: [...keys] });
const uiSection = ([id, keys]: Named): SchemaFormSection => ({ id: `ui/${id}`, title: translate(`host/settings/ui/sections/${id}`), keys: [...keys] });

/**
 * The sections the settings' sections view draws, for the schema the host
 * sent. A plugin gets a section of its own, titled by its id, because
 * plugins come and go; a key named here that the schema lacks is dropped by
 * the view, and a key the schema has that nothing here names goes to its Other.
 */
export function settingsGroups(schema: JsonSchemaObject): SchemaFormGroup[] {
  const plugins = Object.keys(schema.properties ?? {})
    .filter((key) => key.startsWith(PLUGIN))
    .map((key): SchemaFormSection => ({ id: key, title: key.slice(PLUGIN.length), keys: [key] }));
  return [...HOST.map(([id, sections]) => group(id, sections.map(section))), group('plugins', plugins)];
}

/** The Interface tab's groups: the browser's own settings by subject, then the agent tools. */
export function interfaceGroups(): SchemaFormGroup[] {
  const tools: Grouped = ['tools', [['agentTools', toolSettings().map((one) => one.key)]]];
  return [...UI, tools].map(([id, sections]) => group(id, sections.map(uiSection)));
}
