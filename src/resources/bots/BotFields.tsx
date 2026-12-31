import { useState, type ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import { Button, CheckBox, ChoicePicker, Field, FormRow, Note, Section, TextField } from '../../ui/index.js';
import { rootReducer, type AgentInfo, type RootState } from '@microsoft/agent-host-protocol';
import { useChannel } from '../../bridges/channel.js';
import { ADAPTERS, adaptersReducer, CONNECTORS, connectorsReducer, servesAdapters, servesConnectors, type AdapterRow, type ConnectorRow } from '../../bridges/connectors.js';
import { ahpPaths, ROOT } from '../../bridges/data.js';
import type { Offers } from '../../bridges/offers.js';
import type { OperationsState } from '../../bridges/operations-state.js';
import type { PeopleState } from '../../bridges/people.js';
import { useSessionSettings } from '../automations/session-settings.js';
import { COMPUTERS, COMPUTERS_SCHEME, computersReducer, type ComputersState } from '../computers/machines.js';
import { EMOJIcon } from '../emojis.js';
import type { ModelChoice } from '../sessions/composer-commands.js';
import { APPROVALS_KEY } from '../sessions/pill-labels.js';
import { BOT_CHAT_AGENT, BOT_TOOLS, type BotRecord } from './catalogue.js';
import { countValid, freeAlias, managerChoices, withAgent, type BotConnector, type BotDraft } from './draft.js';
import './fields.css';

/** The root config key that names the host's default agent. */
const DEFAULT_AGENT = 'defaultAgent';

/** One choice of a list: its value and its words. */
interface Choice {
  value: string;
  label: string;
}

/** The choices of a list with the held value kept and marked when the host does not list it. */
function keepHeld(choices: Choice[], held: string, known: boolean, missing: (value: string) => string): { choices: Choice[]; gone: boolean } {
  const gone = held !== '' && known && !choices.some((one) => one.value === held);
  return { choices: gone ? [...choices, { value: held, label: missing(held) }] : choices, gone };
}

/** A list field that keeps a value the host no longer lists, marked, until a person picks another. */
function Pick({ label, hint, value, choices, onPick }: { label: string; hint?: string; value: string; choices: Choice[]; onPick: (value: string) => void }): ReactElement {
  return (
    <ChoicePicker label={label} {...(hint === undefined ? {} : { hint })} options={choices.map((one) => ({ value: one.value, label: one.label }))} value={value} onChange={(next) => onPick(next)} />
  );
}

/** A list of checks, one per choice, that keeps an entry the choices do not name, marked, until it is unchecked. */
function CheckList({ name, label, hint, choices, held, missing, onChange }: {
  name: string;
  label: string;
  hint?: string;
  choices: (Choice & { hint?: string })[];
  held: readonly string[];
  missing: (value: string) => string;
  onChange: (next: string[]) => void;
}): ReactElement {
  const shown: (Choice & { hint?: string })[] = [...choices, ...held.filter((one) => !choices.some((choice) => choice.value === one)).map((one) => ({ value: one, label: missing(one) }))];
  return (
    <Field name={name} label={label} {...(hint === undefined ? {} : { hint })}>
      {shown.map((one) => (
        <CheckBox
          key={one.value}
          label={one.label}
          {...(one.hint === undefined ? {} : { hint: one.hint })}
          value={held.includes(one.value)}
          onChange={(on) => onChange(on ? [...held, one.value] : held.filter((value) => value !== one.value))}
        />
      ))}
    </Field>
  );
}

/**
 * What a bot runs on and what it can use: its agent and model, its permission
 * mode, computer and folder, its connectors, tools and template, who it works
 * with, and its group chats. A field shows only where the host serves its list;
 * the template and the folder show on a new bot only. The rules it runs
 * without asking, what it reaches and the group chat tuning are under Advanced.
 */
export function BotFields({ host, offers, fresh, draft, bot, bots, owner, mayAllow, folderPlaceholder, set }: {
  host: string;
  offers: Offers;
  fresh: boolean;
  draft: BotDraft;
  /** The bot as the host sent it, on an edit: what the host answers and nobody writes. */
  bot: BotRecord | undefined;
  /** The host's bots, for a manager and what a bot reaches. */
  bots: readonly BotRecord[];
  /** Whose the bot is, or will be; undefined where the form cannot tell. */
  owner: string | undefined;
  /** Whether this connection may change the bot's `allow`. */
  mayAllow: boolean;
  /** The folder a new bot gets when it names none, where the host's bots show it. */
  folderPlaceholder: string;
  set: (change: Partial<BotDraft>) => void;
}): ReactElement {
  const { t } = useI18n();
  const [folded, setFolded] = useState(true);
  const listed = useStore<AgentInfo[]>(ahpPaths(host).agents);
  const agents = (listed ?? []).filter((one) => one.provider !== BOT_CHAT_AGENT);
  const root = useChannel<RootState>(host, ROOT, rootReducer).state;
  const chosen = root?.config?.values[DEFAULT_AGENT];
  const hostDefault = typeof chosen === 'string' && chosen !== '' ? agents.find((one) => one.provider === chosen) : undefined;
  const missing = (value: string): string => t('bots/edit/missing', { name: value });

  const agentList = keepHeld(
    [
      { value: '', label: hostDefault === undefined ? t('automations/defaults/host') : t('bots/edit/hostDefaultNamed', { name: hostDefault.displayName }) },
      ...agents.map((one) => ({ value: one.provider, label: one.displayName })),
    ],
    draft.agent,
    listed !== undefined,
    missing,
  );

  // The models are those of the agent the bot runs on: its own, else the host's default.
  const running = draft.agent !== '' ? draft.agent : hostDefault?.provider ?? '';
  const settings = useSessionSettings(host, agentList.gone ? '' : running, '', {});
  const agent = agents.find((one) => one.provider === running);
  const models: ModelChoice[] = settings.models ?? (agent?.models ?? []).map((one) => ({ id: one.id, name: one.name }));
  const modelList = keepHeld(
    [{ value: '', label: t('automations/defaults/agent') }, ...models.map((one) => ({ value: one.id, label: one.name }))],
    draft.model,
    models.length > 0,
    missing,
  );

  const computers = useChannel<ComputersState>(host, offers.channels.includes(COMPUTERS_SCHEME) ? COMPUTERS : undefined, computersReducer);
  const computerList = computers.state === undefined ? undefined : keepHeld(
    [{ value: '', label: t('bots/edit/computerHost') }, ...computers.state.records.map((one) => ({ value: one.id, label: one.id }))],
    draft.computer,
    true,
    missing,
  );

  const connectorsRead = useChannel<OperationsState<ConnectorRow>>(host, servesConnectors(offers) ? CONNECTORS.channel : undefined, connectorsReducer);
  const adaptersRead = useChannel<PeopleState<AdapterRow>>(host, servesAdapters(offers) ? ADAPTERS.channel : undefined, adaptersReducer);
  const adapterTitle = (name: string): string => adaptersRead.state?.records.find((one) => one.id === name)?.record.title ?? name;
  const connectorChoices: Choice[] = (connectorsRead.state?.records ?? []).flatMap(({ id, record }) => (record.adapter === undefined ? [] : [{
    value: `connectors://${record.adapter}/${id}`,
    label: `${record.title ?? id} (${adapterTitle(record.adapter)})`,
  }]));
  // A host with no connector to pick, for a bot that names none, has nothing to show here.
  const showsConnectors = connectorsRead.state !== undefined && (connectorChoices.length > 0 || draft.connectors.length > 0);
  const setConnector = (at: number, change: Partial<BotConnector>): void =>
    set({ connectors: draft.connectors.map((one, index) => (index === at ? { ...one, ...change } : one)) });
  const addConnector = (): void => {
    const used = draft.connectors.map((one) => one.target);
    const target = connectorChoices.find((one) => !used.includes(one.value))?.value ?? connectorChoices[0]?.value ?? '';
    set({ connectors: [...draft.connectors, { alias: freeAlias(target, draft.connectors.map((one) => one.alias)), target }] });
  };

  // The modes are those the agent's settings list, where it lists them.
  const modeSchema = settings.options.find((one) => one.key === APPROVALS_KEY)?.schema;
  const modes = (modeSchema?.enum ?? []).map((one, index) => ({ value: String(one), label: modeSchema?.enumLabels?.[index] ?? String(one) }));
  const modeList = keepHeld([{ value: '', label: t('bots/edit/permissionModeDefault') }, ...modes], draft.permissionMode, modes.length > 0, missing);
  const mode = modes.length > 0 ? (
    <Pick label={t('bots/edit/permissionMode')} hint={t('bots/edit/permissionModeHint')} value={draft.permissionMode} choices={modeList.choices} onPick={(permissionMode) => set({ permissionMode })} />
  ) : (
    <TextField label={t('bots/edit/permissionMode')} hint={t('bots/edit/permissionModeHint')} value={draft.permissionMode} placeholder={t('bots/edit/permissionModeDefault')} onChange={(permissionMode) => set({ permissionMode })} />
  );

  // What the host answers about the bot's machine, shown as it is.
  const machine = bot?.machineFolder === undefined ? undefined
    : bot.machineFolder === 'mounted' ? t('bots/edit/machineMounted')
      : bot.machineFolder === 'inside' ? t('bots/edit/machineInside')
        : t('bots/edit/machineOther', { where: bot.machineFolder });

  const toolChoices = BOT_TOOLS.map((one) => ({
    value: one,
    label: t(`bots/edit/tool_${one}`),
    ...(one === 'post_message' ? { hint: t('bots/edit/toolPostMessageHint') } : {}),
  }));

  const slug = bot?.id;
  const others = bots.filter((one) => one.id !== slug && (owner === undefined || one.owner === owner));
  const managerList = keepHeld(
    [{ value: '', label: t('bots/edit/managerNone') }, ...managerChoices(bots, slug, owner).map((one) => ({ value: one.id, label: one.name }))],
    draft.manager,
    true,
    missing,
  );
  const showsManager = managerList.choices.length > 1;
  const reachChoices = [
    { value: 'owner', label: t('bots/edit/reachesOwner') },
    ...others.map((one) => ({ value: `bot:${one.id}`, label: one.name })),
  ];

  const agentHint = agentList.gone
    ? t('bots/edit/agentMissing')
    : fresh ? (draft.agent === '' ? t('bots/edit/agentDefaultHint') : undefined) : t('bots/edit/agentChangeHint');

  const folder = fresh ? (
    <TextField label={t('bots/edit/folder')} hint={t('bots/edit/folderHint')} value={draft.workspace} placeholder={folderPlaceholder} onChange={(next) => set({ workspace: next })} />
  ) : null;

  return (
    <>
      <Section icon={EMOJIcon.agents} title={t('bots/edit/runsOn')} />
      <FormRow>
        <Pick label={t('bots/edit/agent')} {...(agentHint === undefined ? {} : { hint: agentHint })} value={draft.agent} choices={agentList.choices} onPick={(value) => set(withAgent(draft, value))} />
        <Pick label={t('bots/edit/model')} {...(agentHint === undefined ? {} : { hint: t('bots/edit/modelHint') })} value={draft.model} choices={modelList.choices} onPick={(model) => set({ model })} />
      </FormRow>
      {mode}
      {computerList === undefined ? folder : (
        <FormRow>
          <Pick label={t('bots/edit/computer')} {...(fresh ? { hint: t('bots/edit/computerHint') } : {})} value={draft.computer} choices={computerList.choices} onPick={(computer) => set({ computer })} />
          {folder}
        </FormRow>
      )}
      {machine === undefined ? null : <Note>{machine}</Note>}
      {bot?.agentsWaiting === true ? <Note>{t('bots/edit/agentsWaiting')}</Note> : null}
      <CheckBox label={t('bots/edit/folderOnly')} hint={t('bots/edit/folderOnlyHint')} value={draft.folderOnly} onChange={(folderOnly) => set({ folderOnly })} />

      <Section icon={EMOJIcon.connectors} title={t('bots/edit/canUse')} />
      {!showsConnectors ? null : (
        <Field name="connectors" label={t('bots/edit/connectors')} hint={t('bots/edit/connectorsHint')}>
          {draft.connectors.map((one, at) => (
            <div key={at} className="web-bot-connector">
              <TextField value={one.alias} ariaLabel={t('bots/edit/connectorAlias')} onChange={(next) => setConnector(at, { alias: next })} />
              <ChoicePicker options={keepHeld(connectorChoices, one.target, true, missing).choices.map((choice) => ({ value: choice.value, label: choice.label }))} value={one.target} ariaLabel={t('bots/edit/connectors')} onChange={(next) => setConnector(at, { target: next })} />
              <Button label={t('bots/edit/connectorRemove')} onClick={() => set({ connectors: draft.connectors.filter((_, index) => index !== at) })} />
            </div>
          ))}
          {connectorChoices.length === 0 ? null : <div><Button label={t('bots/edit/connectorAdd')} onClick={addConnector} /></div>}
        </Field>
      )}
      <CheckList name="tools" label={t('bots/edit/tools')} hint={t('bots/edit/toolsHint')} choices={toolChoices} held={draft.tools} missing={missing} onChange={(tools) => set({ tools })} />
      {fresh ? (
        <TextField label={t('bots/edit/template')} hint={t('bots/edit/templateHint')} value={draft.template} placeholder={t('bots/edit/templateDefault')} onChange={(next) => set({ template: next })} />
      ) : null}

      {showsManager ? (
        <>
          <Section icon={EMOJIcon.bots} title={t('bots/edit/worksWith')} />
          <Pick label={t('bots/edit/manager')} hint={t('bots/edit/managerHint')} value={draft.manager} choices={managerList.choices} onPick={(manager) => set({ manager })} />
        </>
      ) : null}

      <Section icon={EMOJIcon.group} title={t('bots/edit/groupChats')} />
      <CheckBox label={t('bots/edit/readsGroups')} hint={t('bots/edit/readsGroupsHint')} value={draft.readsGroups} onChange={(readsGroups) => set({ readsGroups })} />

      <Section icon={EMOJIcon.settings} title={t('bots/edit/advanced')} folded={folded} onFold={() => setFolded(!folded)} />
      {folded ? null : (
        <>
          <TextField
            label={t('bots/edit/allow')}
            hint={mayAllow ? t('bots/edit/allowHint') : t('bots/edit/allowOwnerOnly')}
            multiline
            rows={3}
            spellCheck={false}
            value={draft.allow}
            readOnly={!mayAllow}
            onChange={(allow) => set({ allow })}
          />
          <CheckList name="reaches" label={t('bots/edit/reaches')} hint={t('bots/edit/reachesHint')} choices={reachChoices} held={draft.reaches} missing={missing} onChange={(reaches) => set({ reaches })} />
          {draft.manager === '' ? null : (
            <CheckBox label={t('bots/edit/wakesManager')} value={draft.wakesManager} onChange={(wakesManager) => set({ wakesManager })} />
          )}
          <FormRow>
            <TextField
              label={t('bots/edit/mentionDelay')}
              hint={t('bots/edit/mentionDelayHint')}
              type="number"
              min={1}
              value={draft.mentionDelay}
              placeholder={t('bots/edit/pluginDefault')}
              {...(countValid(draft.mentionDelay, false) ? {} : { error: t('bots/edit/countWrong') })}
              onChange={(mentionDelay) => set({ mentionDelay })}
            />
            <TextField
              label={t('bots/edit/wakeMessages')}
              hint={t('bots/edit/wakeMessagesHint')}
              type="number"
              min={1}
              value={draft.wakeMessages}
              placeholder={t('bots/edit/pluginDefault')}
              {...(countValid(draft.wakeMessages, true) ? {} : { error: t('bots/edit/wholeWrong') })}
              onChange={(wakeMessages) => set({ wakeMessages })}
            />
          </FormRow>
        </>
      )}
    </>
  );
}
