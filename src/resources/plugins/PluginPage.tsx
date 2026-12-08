import { useEffect, useState, type ReactElement } from 'react';
import { rootReducer, type RootState } from '@microsoft/agent-host-protocol';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Badge, type BadgeTone, Button, CheckBox, DangerZone, Note, Page, PageActions, PageHead, Text } from '../../ui/index.js';
import { KeptTabs } from '../../ui/navigation/KeptTabs.js';
import { useChannel } from '../../bridges/channel.js';
import { ahpPaths, ROOT } from '../../bridges/data.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { useOwnGrants } from '../../bridges/own-grants.js';
import type { PeopleState } from '../../bridges/people.js';
import { availablePlugins, installedFiles, PLUGINS, pluginsReducer, restartNeeded, specEnabled, type InstalledFiles, type ListedPlugin, type PluginRow, type PluginState } from '../../bridges/plugins.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { EMOJIcon } from '../emojis.js';
import { mayChangeVersion, mayList, mayReload, mayRemove, mayToggle, mayUpdate, reloadOne, removeOne, saidOf, toggleMethod, togglePlugin, updateOne, versionsByPath } from './actions.js';
import { openVersions } from './open-versions.js';
import { versionsEntry } from './versions.js';
import { marketplaceFacts, PluginFacts, ReadText, TabBody, urlOf } from './ListTabs.js';
import { Options } from './Options.js';
import { Features, installationFacts, Overview } from './Overview.js';
import { GrantNotice } from './GrantNotice.js';
import { waitsForGrant } from './permissions.js';
import { keepPluginTabKey, pluginTab, pluginTabKey } from './state.js';
import { mayRestart } from '../../bridges/restart.js';
import { RESTART_HOST } from '../host/restart.js';
import { PageTitle } from '../../shell/HostIcon.js';
import { PageSpinner } from '../../ui/display/PageSpinner.js';

const TONE: Record<PluginState, BadgeTone> = {
  error: 'danger',
  missing: 'danger',
  incompatible: 'warning',
  unconfigured: 'warning',
  ready: 'success',
  disabled: 'default',
};

/** A button's tooltip, when the host says what its command does. */
const said = (text: string | undefined): { title?: string } => (text === undefined ? {} : { title: text });

/** The end of the Settings tab: Remove, with a choice to keep the package installed. */
function RemoveZone({ host, id, title }: { host: string; id: string; title: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [keep, setKeep] = useState(false);
  return (
    <DangerZone
      label={t('plugins/remove/button')}
      description={t('plugins/remove/note')}
      onConfirm={() => void removeOne(host, id, title, keep).then((gone) => { if (gone) scena.surfaces.close(pluginTab(host, id)); })}
    >
      <CheckBox label={t('plugins/remove/keep')} value={keep} onChange={setKeep} />
    </DangerZone>
  );
}

/**
 * One of the host's plugins, as VS Code draws an installed extension: its
 * head with its id, version and module, its state and Enable or Disable,
 * over *Overview*, *Features*, *Changelog* when its package has one, and
 * *Settings* with Remove at the end. What the page says comes from the
 * installed package; a list it came from adds only its *Marketplace* facts.
 */
export default function PluginPage({ host, plugin: id }: { host: string; plugin: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const grants = useOwnGrants(host, offers);
  const plugins = useChannel<PeopleState<PluginRow>>(host, PLUGINS.channel, pluginsReducer);
  // The host marks its root once it holds a change only a restart applies.
  const root = useChannel<RootState>(host, ROOT, rootReducer);
  const version = plugins.state?.records.find((one) => one.id === id)?.record.version;
  const lists = mayList(offers);
  const reads = offers.methods.includes(PLUGINS.details);

  // The README and changelog of the package the host loads, read again when its version changes.
  const [files, setFiles] = useState<InstalledFiles | undefined>(undefined);
  useEffect(() => {
    let live = true;
    if (!reads) return undefined;
    void installedFiles(host, id).then((answer) => { if (live) setFiles(answer); }, () => { if (live) setFiles(undefined); });
    return () => { live = false; };
  }, [host, id, version, reads]);

  // What the host's lists hold of this plugin: the entry it was installed from,
  // when it came from one, for the Marketplace facts; and the entry its
  // versions come from, which may be a list that has it installed from none.
  const [entries, setEntries] = useState<ListedPlugin[]>([]);
  useEffect(() => {
    let live = true;
    if (!lists) return undefined;
    void availablePlugins(host).then(
      (answer) => { if (live) setEntries(answer.plugins.filter((one) => one.installed?.id === id)); },
      // A list the host cannot read leaves the page with no Marketplace facts and no versions.
      () => { if (live) setEntries([]); },
    );
    return () => { live = false; };
  }, [host, id, version, lists]);
  const listed = entries.find((one) => one.installed?.marketplace === one.marketplace);
  const versioned = versionsEntry(entries, id);

  if (plugins.error !== null) return <PageAlert tone="danger" title={t('plugins/notices/none')} message={plugins.error} />;
  if (plugins.state === undefined) return <PageSpinner label={t('plugins/notices/reading')} />;
  const row = plugins.state.records.find((one) => one.id === id)?.record;
  if (row === undefined) return <PageAlert tone="warning" message={t('plugins/page/gone')} />;
  const title = row.title ?? id;
  const manifest = row.manifest;
  const uri = [`${PLUGINS.channel}${id}`, row.version, row.module].filter((one) => one !== undefined).join(' \u{00B7} ');
  const restartable = mayRestart(offers);
  const updates = mayUpdate(offers, grants, row);
  const changes = mayChangeVersion(offers, grants, row, versioned);
  // An Incompatible plugin wants another sdk; Update is what fixes it, so it leads.
  const update = updates ? (
    <Button
      size="sm"
      variant={row.state === 'incompatible' ? 'primary' : 'default'}
      label={t('plugins/versions/update')}
      {...said(saidOf(offers, PLUGINS.update))}
      onClick={() => void updateOne(host, id, title, restartable)}
    />
  ) : null;
  const change = changes && versioned !== undefined ? (
    <Button size="sm" label={t('plugins/versions/change')} onClick={() => openVersions(scena, host, id, title, versioned, row.version, restartable)} />
  ) : null;

  const facts = (
    <PluginFacts
      sections={[
        { title: t('plugins/page/installation'), items: installationFacts(host, row, t) },
        ...(listed === undefined ? [] : [{ title: t('plugins/listed/marketplace'), items: marketplaceFacts(listed, listed.installed?.version ?? row.version ?? listed.versions[0]?.version ?? '', t) }]),
      ]}
      categories={manifest?.categories ?? []}
      resources={(manifest?.links ?? []).map((link) => ({ title: link.title, url: urlOf(link.url) }))}
    />
  );

  return (
    <Page>
      <PageHead>
        <PageTitle
          icons={manifest?.icons}
          emoji={EMOJIcon.hostPlugins}
          title={title}
          uri={uri}
          state={waitsForGrant(row)
            ? <Badge tone="warning" text={t('plugins/states/waiting')} />
            : <Badge tone={TONE[row.state]} text={t(`plugins/states/${row.state}`)} />}
        />
        {manifest?.description === undefined ? null : <Note>{manifest.description}</Note>}
        {versionsByPath(offers, grants, row) ? <Note>{t('plugins/versions/byPath')}</Note> : null}
        {mayToggle(offers, grants, row) || mayReload(offers) || update !== null || change !== null ? (
          <PageActions>
            {update}
            {change}
            {mayReload(offers) ? (
              <Button size="sm" label={t('plugins/actions/reimport')} {...said(saidOf(offers, PLUGINS.reload))} onClick={() => void reloadOne(host, id)} />
            ) : null}
            {mayToggle(offers, grants, row) ? (
              <Button
                size="sm"
                label={t(specEnabled(row.spec) ? 'plugins/actions/disable' : 'plugins/actions/enable')}
                {...said(saidOf(offers, toggleMethod(row)))}
                onClick={() => void togglePlugin(host, id, row)}
              />
            ) : null}
          </PageActions>
        ) : null}
      </PageHead>
      <GrantNotice host={host} id={id} row={row} />
      {restartNeeded(root.state) ? (
        <Alert tone="warning">
          {t('plugins/restart')}
          {mayRestart(offers) ? <> <Button size="sm" label={t('host/restart/button')} onClick={() => void scena.commands.execute(RESTART_HOST, { host })} /></> : null}
        </Alert>
      ) : null}
      <KeptTabs
        tabs={[
          { key: 'overview', title: t('plugins/page/overview'), child: <TabBody>{facts}<Overview host={host} id={id} row={row} readme={files?.readme} /></TabBody> },
          { key: 'features', title: t('plugins/listed/features'), child: <TabBody><Features host={host} id={id} row={row} /></TabBody> },
          ...(files?.changelog === undefined ? [] : [{
            key: 'changelog',
            title: t('plugins/listed/changelog'),
            child: <TabBody><ReadText text={files.changelog} /></TabBody>,
          }]),
          { key: 'settings', title: t('plugins/page/settings'), child: (
            <>
              <Options host={host} id={id} row={row} />
              {mayRemove(offers) ? <RemoveZone host={host} id={id} title={title} /> : null}
            </>
          ) },
        ]}
        defaultValue={pluginTabKey()}
        onChange={keepPluginTabKey}
      />
    </Page>
  );
}
