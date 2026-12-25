import { useMemo, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Note } from '../../ui/index.js';
import { KindPanel } from '../agents/Customizations.js';
import { customizationKinds } from '../agents/kinds.js';
import { useActiveSession } from './active.js';
import './tooling.css';
import { ToolingHead } from './ToolingHead.js';

/**
 * The focused session's skills, the list the agent page draws for the kind:
 * grouped by where they come from, searched, and a click on one shows it in
 * full, its Markdown read from the host.
 */
export default function SkillsView(): ReactElement {
  const { t } = useI18n();
  const { host, summary, session } = useActiveSession();
  const tab = useMemo(() => customizationKinds(session?.customizations).find((one) => one.kind === 'skill'), [session?.customizations]);
  if (summary === undefined) return <Note inset>{t('sessions/tooling/noSession')}</Note>;
  return (
    <div className="web-tooling web-tooling--kinds">
      <ToolingHead title={t('sessions/tooling/skills')} count={tab?.count ?? 0} summary={summary} />
      {tab === undefined ? <Note>{t('sessions/tooling/noSkills')}</Note> : <KindPanel host={host} tab={tab} />}
    </div>
  );
}
