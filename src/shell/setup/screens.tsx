/**
 * The wizard's screens: six questions, then what was set.
 *
 * A question is a setting drawn as cards or as a strip. Every answer is
 * written through the setting's own writer, so a choice made here and one made
 * in the settings window are the same choice (plan: the first window is set up
 * by a wizard, tasks 03 and 04).
 */

import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { useI18n, useScena } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';
import { Blocks, Button, ChoiceCards, DetailList, Group, Note, Row, Segments, Text } from '../../ui/index.js';
import { CheckBox } from '@softov/scena/ui';
import { EMOJIcon } from '../../resources/emojis.js';
import { MODES } from '../../resources/agent-tools/registry.js';
import { MAIN_LAYOUTS } from '../view/layouts.js';
import { WANTS_ALERTS, WANTS_PUSH } from '../notify/wish.js';
import { showView, viewEntries } from '../right-sidebar.js';
import { uiSettings, type UiKey, type UiSetting } from '../ui-settings/settings.js';
import { AIMS, FIRST_AIM, itemsFor, viewsFor } from './aims.js';
import { showOnly } from './setup.js';

/** The setting `key`, its value now, and a writer that draws the screen again. */
function useSetting(key: UiKey): { setting: UiSetting | undefined; value: string; set: (next: string) => void } {
  const scena = useScena();
  const setting = useMemo(() => uiSettings().find((one) => one.key === key), [key]);
  const [value, setValue] = useState(() => setting?.read(scena) ?? '');
  useEffect(() => {
    if (setting === undefined) return undefined;
    const held = setting.watch(scena, () => setValue(setting.read(scena)));
    setValue(setting.read(scena));
    return () => held.dispose();
  }, [setting, scena]);
  const set = useCallback((next: string) => setting?.apply(scena, next), [setting, scena]);
  return { setting, value, set };
}

/** A setting's values as cards, one picked, with an icon for each where `icons` has one. */
function SettingCards({ setting: key, icons }: { setting: UiKey; icons?: Record<string, string> }): ReactElement | null {
  const scena = useScena();
  const { setting, value, set } = useSetting(key);
  if (setting === undefined) return null;
  const options = setting.values(scena).map((one) => ({
    id: one,
    label: setting.label(one, scena),
    ...(icons?.[one] === undefined ? {} : { icon: icons[one] }),
  }));
  return <ChoiceCards options={options} picked={[value]} many={false} numbered onPick={set} />;
}

/** A setting's values as one strip, for an answer of two or three. */
function SettingStrip({ setting: key, label }: { setting: UiKey; label: string }): ReactElement | null {
  const scena = useScena();
  const { setting, value, set } = useSetting(key);
  if (setting === undefined) return null;
  // In a row, or the group's column stretches the strip the width of the page.
  return (
    <Row>
      <Segments
        label={label}
        options={setting.values(scena).map((one) => ({ id: one, label: setting.label(one, scena) }))}
        value={value}
        onChange={set}
      />
    </Row>
  );
}

/** The language, the theme and whether it is light or dark. */
function Words(): ReactElement {
  const { t } = useI18n();
  return (
    <Blocks>
      <Group title={t('shell/setup/words/language')}><SettingCards setting="ui.language" /></Group>
      <Group title={t('shell/setup/words/theme')}><SettingCards setting="ui.theme" /></Group>
      <Group title={t('shell/setup/words/mode')}><SettingStrip setting="ui.themeMode" label={t('shell/setup/words/mode')} /></Group>
    </Blocks>
  );
}

/** What the window holds: the answers show their sections and their views at once. */
function Aims(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [picked, setPicked] = useState<readonly string[]>([FIRST_AIM]);
  const apply = useCallback((next: readonly string[]) => {
    setPicked(next);
    // Nothing picked leaves the window as it is, so an empty bar never greets a person.
    if (next.length === 0) return;
    showOnly(scena, itemsFor(next));
    const keep = viewsFor(next);
    for (const view of viewEntries(scena)) {
      if (!keep.includes(view.key)) scena.surfaces.close(view.key);
    }
    for (const view of keep) showView(scena, view);
    const right = scena.layout.get().surfaces['sidebar:right'];
    scena.layout.setSurface('sidebar:right', { ...right, visible: keep.length > 0 });
  }, [scena]);
  const flip = (id: string): void => apply(picked.includes(id) ? picked.filter((one) => one !== id) : [...picked, id]);
  return (
    <ChoiceCards
      options={AIMS.map((one) => ({ id: one.id, label: t(`shell/setup/aims/${one.id}`), hint: t(`shell/setup/aims/${one.id}Hint`) }))}
      picked={[...picked]}
      many
      numbered
      onPick={flip}
    />
  );
}

/** How a chat reads, and where a session opens. */
function Sessions(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const opens = useSetting('ui.sessionOpens');
  // A session in the sidebar needs the sidebar, which the empty window closed.
  useEffect(() => {
    if (opens.value !== 'right') return;
    const right = scena.layout.get().surfaces['sidebar:right'];
    if (right?.visible !== true) scena.layout.setSurface('sidebar:right', { ...right, visible: true });
  }, [opens.value, scena]);
  return (
    <Blocks>
      <Group title={t('shell/setup/sessions/reads')}><SettingStrip setting="ui.toolsExpanded" label={t('shell/setup/sessions/reads')} /></Group>
      <Group title={t('shell/setup/sessions/opens')}><SettingStrip setting="ui.sessionOpens" label={t('shell/setup/sessions/opens')} /></Group>
    </Blocks>
  );
}

/** Every command the agent can be given, set to one mode. */
function Tools(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const marks = useMemo(() => uiSettings().filter((one) => one.key.startsWith('ui.agentTools.')), []);
  const read = (at: Scena): string => {
    const values = marks.map((one) => one.read(at));
    return values.length > 0 && values.every((one) => one === values[0]) ? values[0] ?? '' : '';
  };
  const [mode, setMode] = useState(() => read(scena));
  const pick = (next: string): void => {
    for (const mark of marks) mark.apply(scena, next);
    setMode(next);
  };
  return (
    <Blocks>
      <ChoiceCards
        options={MODES.map((one) => ({ id: one, label: t(`sessions/agentTools/modes/${one}`), hint: t(`shell/setup/tools/${one}`) }))}
        picked={[mode]}
        many={false}
        numbered
        onPick={pick}
      />
      <Note small>{t('shell/setup/tools/count', { count: marks.length })}</Note>
    </Blocks>
  );
}

/** What the window and the browser may say, and where a toast appears. */
function Notify(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [alerts, setAlerts] = useState(() => WANTS_ALERTS.read(scena.store) === 'yes');
  const [push, setPush] = useState(() => WANTS_PUSH.read(scena.store) === 'yes');
  return (
    <Blocks>
      <CheckBox
        label={t('shell/setup/notify/alerts')}
        hint={t('shell/setup/notify/alertsHint')}
        value={alerts}
        onChange={(next) => { setAlerts(next); WANTS_ALERTS.set(scena.store, next ? 'yes' : 'no'); }}
      />
      <CheckBox
        label={t('shell/setup/notify/push')}
        hint={t('shell/setup/notify/pushHint')}
        value={push}
        onChange={(next) => { setPush(next); WANTS_PUSH.set(scena.store, next ? 'yes' : 'no'); }}
      />
      <Group title={t('shell/setup/notify/corner')}><SettingStrip setting="ui.toastCorner" label={t('shell/setup/notify/corner')} /></Group>
      <Note small>{t('shell/setup/notify/later')}</Note>
    </Blocks>
  );
}

/** How pages sit beside each other in the main area. */
function MainArea(): ReactElement {
  const icons = useMemo(() => Object.fromEntries(MAIN_LAYOUTS.map((one) => [one.id, one.icon])), []);
  return <SettingCards setting="ui.layout" icons={icons} />;
}

/** What was set, and where each of it is changed. */
function Done(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const rows: Array<[string, UiKey]> = [
    [t('shell/setup/words/language'), 'ui.language'],
    [t('shell/setup/words/theme'), 'ui.theme'],
    [t('shell/setup/sessions/reads'), 'ui.toolsExpanded'],
    [t('shell/setup/sessions/opens'), 'ui.sessionOpens'],
    [t('shell/setup/layout/title'), 'ui.layout'],
  ];
  const held = uiSettings();
  return (
    <Blocks>
      <DetailList inline>
        {rows.flatMap(([label, key]) => {
          const setting = held.find((one) => one.key === key);
          if (setting === undefined) return [];
          return [<dt key={`${key}-t`}>{label}</dt>, <dd key={`${key}-d`}>{setting.label(setting.read(scena), scena)}</dd>];
        })}
      </DetailList>
      <Group title={t('shell/setup/done/change')}>
        <Blocks>
          <Text text={t('shell/setup/done/changeHint')} />
          <Row wrap gap="var(--oo-spacing-sm)">
            <Button variant="tool" onClick={() => void scena.commands.execute('workbench.customizeLayout')}>{EMOJIcon.layoutGroups} {t('shell/layout/title')}</Button>
            <Button variant="tool" onClick={() => void scena.commands.execute('ahp.openInterfaceSettings')}>{EMOJIcon.interface} {t('host/commands/interface')}</Button>
          </Row>
        </Blocks>
      </Group>
    </Blocks>
  );
}

/** One screen of the wizard: its words are `shell/setup/<id>/title` and `/line`. */
export interface Screen {
  id: string;
  Body: () => ReactElement;
}

/** The six questions, in Softov's order, then what was set. */
export const SCREENS: readonly Screen[] = [
  { id: 'words', Body: Words },
  { id: 'aims', Body: Aims },
  { id: 'sessions', Body: Sessions },
  { id: 'tools', Body: Tools },
  { id: 'notify', Body: Notify },
  { id: 'layout', Body: MainArea },
  { id: 'done', Body: Done },
];
