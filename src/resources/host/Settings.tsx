import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, type JsonSchemaObject, Note, Page, PageActions, SchemaForm, Spinner } from '../../ui/index.js';
import { KeptTabs } from '../../ui/navigation/KeptTabs.js';
import { rootReducer, type RootState, type StateAction } from '@microsoft/agent-host-protocol';
import { ahpPaths, hostBridge, ROOT } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import { disablePlugin, enablePlugin, setPluginOption } from '../../bridges/plugins.js';
import { hostSaid } from '../../bridges/said.js';
import { rereadAfterChange } from '../plugins/actions.js';
import { pluginSchema, pluginValues, splitSave, type PluginChange } from './plugin-keys.js';
import { useChannel } from '../../bridges/channel.js';
import { readUi, uiFields, uiSettings, watchUi, writeUi } from '../../shell/ui-settings/settings.js';
import { changedKeys } from './config.js';
import { interfaceGroups, settingsGroups } from './sections.js';
import { keepSettingsTab, settingsTab, type SettingsPlace } from './place.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { TrustedSites } from './Trusted.js';
import { JsonCodeEditor } from '../editor/JsonCodeEditor.js';
import { fieldsGlyphView, jsonGlyphView, sectionsGlyphView, yamlView } from '../editor/yamlView.js';
import './settings.css';

/**
 * A host's unsaved edits and the view last chosen on each tab, kept while the
 * settings move from one place to another, which mounts the page again, and
 * while the other tab shows.
 */
const drafts = new Map<string, Record<string, unknown>>();
const chosenViews = new Map<string, string>();

/** The UI settings now, again whenever one changes, from the form or from its menu. */
function useUi(): Record<string, string> {
  const scena = useScena();
  const [ui, setUi] = useState(() => readUi(scena));
  useEffect(() => {
    const watching = watchUi(scena, () => setUi(readUi(scena)));
    setUi(readUi(scena));
    return () => watching.dispose();
  }, [scena]);
  return ui;
}

/** Sends one plugin's part of a save: each changed option, one at a time, then its turn on or off. */
async function savePlugin(host: string, part: PluginChange): Promise<void> {
  for (const [key, value] of Object.entries(part.options)) await setPluginOption(host, part.id, key, value);
  if (part.enabled !== undefined) await (part.enabled ? enablePlugin(host, part.id) : disablePlugin(host, part.id));
}

/** The host's settings, as the schema it publishes describes them; they wait for Save. */
function HostSettings({ host }: { host: string }): ReactElement {
  const { t, locale } = useI18n();
  const { state, error } = useChannel<RootState>(host, ROOT, rootReducer);
  const config = state?.config;
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  // A reader without the plugins list grant sees no plugin key.
  const held = useMemo(() => pluginValues(config?.values ?? {}, offers, grants), [config, offers, grants]);
  // Null shows what the host holds.
  const [edited, setEdited] = useState<Record<string, unknown> | null>(() => drafts.get(host) ?? null);
  const [saved, setSaved] = useState(false);
  // The plugins whose part of the last save the host refused, with its words.
  const [refused, setRefused] = useState<{ id: string; said: string }[]>([]);
  // While the JSON text does not parse, the form holds the last value that did; Save waits for it.
  const [jsonValid, setJsonValid] = useState(true);
  // A plugin's options and `enabled` are locked for a reader without the grant of the method that saves them.
  const schema = useMemo(
    () => (config === undefined ? undefined : pluginSchema(config.schema as unknown as JsonSchemaObject, held, offers, grants)),
    [config, held, offers, grants],
  );
  // The section titles are translated when the groups are built, so a language switch builds them again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const views = useMemo(() => (schema === undefined ? [] : [fieldsGlyphView, jsonGlyphView, yamlView, sectionsGlyphView(settingsGroups(schema))]), [schema, locale]);

  // What the host holds, again whenever it changes; a draft carried in from another place survives the first read.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    drafts.delete(host);
    setEdited(null);
  }, [held, host]);

  const values = edited ?? held;
  const change = (next: Record<string, unknown>): void => {
    drafts.set(host, next);
    setEdited(next);
    setSaved(false);
  };
  const reset = (): void => {
    drafts.delete(host);
    setEdited(null);
  };

  if (error !== null) return <PageAlert tone="danger" title={t('host/settings/unreadable')} message={error} />;
  if (state === undefined) return <Spinner label={t('host/settings/reading')} />;
  if (config === undefined || schema === undefined) return <PageAlert tone="info" message={t('host/settings/none')} />;

  const changed = changedKeys(held, values);
  const dirty = Object.keys(changed).length > 0;
  // Host keys go in one root/configChanged; each plugin's part goes through the plugin methods, which check the plugin grants.
  const save = async (): Promise<void> => {
    const parts = splitSave(changed, held, values);
    setRefused([]);
    if (Object.keys(parts.host).length > 0) hostBridge(host).dispatch(ROOT, { type: 'root/configChanged', config: parts.host } as StateAction);
    const failed: { id: string; said: string }[] = [];
    for (const part of parts.plugins) {
      try {
        await savePlugin(host, part);
      } catch (caught) {
        failed.push({ id: part.id, said: hostSaid(caught) });
      }
    }
    if (parts.plugins.length > 0) await rereadAfterChange(host);
    // A refused part stays in the draft, so the person sees it and can change it.
    if (failed.length === 0) drafts.delete(host);
    setRefused(failed);
    setSaved(failed.length === 0);
  };
  return (
    <div className="web-settings__tab">
      <SchemaForm
        schema={schema}
        value={values}
        onChange={change}
        baseline={held}
        jsonEditor={JsonCodeEditor}
        onJsonValidChange={setJsonValid}
        views={views}
        defaultView={chosenViews.get(host) ?? 'sections'}
        onViewChange={(id) => chosenViews.set(host, id)}
        fieldActions
      />
      {refused.map((one) => <Alert key={one.id} tone="danger" title={t('host/settings/pluginNotSaved', { plugin: one.id })} message={one.said} />)}
      <PageActions>
        <Button label={t('host/settings/save')} variant="primary" disabled={!dirty || !jsonValid} {...(jsonValid ? {} : { title: t('host/settings/fixJson') })} onClick={() => void save()} />
        <Button label={t('host/settings/reset')} disabled={!dirty} onClick={reset} />
        {saved && !dirty ? <Note inline>{t('host/settings/saved')}</Note> : null}
      </PageActions>
    </div>
  );
}

/**
 * The browser's own settings, the same on every host. Each applies as it
 * changes and is kept where its menu keeps it, so there is nothing to save
 * (decision: UI settings have their own tab in the settings window).
 */
function InterfaceSettings(): ReactElement {
  const scena = useScena();
  const { t, locale } = useI18n();
  const ui = useUi();
  // The bot setting's values are the focused host's bots, so a change of any setting builds the fields again.
  const schema = useMemo<JsonSchemaObject>(
    () => ({ type: 'object', properties: uiFields(scena) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, ui, scena],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const views = useMemo(() => [fieldsGlyphView, jsonGlyphView, yamlView, sectionsGlyphView(interfaceGroups())], [locale]);
  // A key taken out, by its Reset or the JSON view, goes back to its usual value.
  const change = (next: Record<string, unknown>): void => {
    for (const one of uiSettings()) writeUi(scena, one.key, next[one.key]);
  };
  return (
    <div className="web-settings__tab">
      <SchemaForm
        schema={schema}
        value={ui}
        onChange={change}
        baseline={ui}
        jsonEditor={JsonCodeEditor}
        views={views}
        defaultView={chosenViews.get('ui') ?? 'sections'}
        onViewChange={(id) => chosenViews.set('ui', id)}
        fieldActions
      />
      <PageActions>
        <Note inline>{t('host/settings/ui/atOnce')}</Note>
      </PageActions>
    </div>
  );
}

/**
 * The settings: the host's on one tab, the browser's own on the next, and the sites it trusts on the last. The
 * place draws the title and *Open in*: the window on its title bar, a tab as
 * its name and a strip button (`ahp.settings.openIn`).
 */
export default function SettingsPage({ host, place = 'main' }: { host: string; place?: SettingsPlace }): ReactElement {
  const { t } = useI18n();
  return (
    <Page>
      <KeptTabs
        tabs={[
          { key: 'host', title: t('host/settings/tabs/host'), child: <HostSettings host={host} /> },
          { key: 'ui', title: t('host/settings/tabs/ui'), child: <InterfaceSettings /> },
          { key: 'sites', title: t('host/settings/tabs/sites'), child: <div className="web-settings__tab"><TrustedSites /></div> },
        ]}
        defaultValue={settingsTab()}
        onChange={keepSettingsTab}
      />
    </Page>
  );
}
