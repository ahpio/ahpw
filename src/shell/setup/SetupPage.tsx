/**
 * The setup wizard: one question a screen, in an empty window that fills as
 * the answers come.
 *
 * Every answer applies where it is made, so there is nothing to save at the
 * end and nothing to undo on a skip: the window a person walked out of is the
 * window they keep (plan: the first window is set up by a wizard, task 02).
 */

import { useState, type ReactElement } from 'react';
import { useI18n, useScena } from '@softov/scena/react';
import { Blocks, Button, Divider, Page, PageHead, Row, StepDots, Text } from '../../ui/index.js';
import { SCREENS } from './screens.js';
import { finishSetup, skipSetup } from './setup.js';

export default function SetupPage(): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [at, setAt] = useState(0);
  const screen = SCREENS[at] ?? SCREENS[0]!;
  const last = at === SCREENS.length - 1;
  const Body = screen.Body;
  return (
    <Page>
      <PageHead>
        <Text variant="h2" text={t(`shell/setup/${screen.id}/title`)} />
        <Text text={t(`shell/setup/${screen.id}/line`)} muted />
      </PageHead>
      <Blocks>
        <Body />
      </Blocks>
      <Divider />
      <Row justify="space-between" align="center">
        <StepDots
          label={t('shell/setup/steps')}
          titles={SCREENS.map((one) => t(`shell/setup/${one.id}/title`))}
          at={at}
          done={SCREENS.map((_one, index) => index < at)}
          onPick={setAt}
        />
        <Row justify="end" align="center" gap="var(--oo-spacing-sm)">
          <Button variant="link" onClick={() => skipSetup(scena)}>{t('shell/setup/skip')}</Button>
          <Button disabled={at === 0} onClick={() => setAt((now) => Math.max(0, now - 1))}>{t('shell/setup/back')}</Button>
          <Button variant="primary" onClick={() => (last ? finishSetup(scena) : setAt((now) => Math.min(SCREENS.length - 1, now + 1)))}>
            {t(last ? 'shell/setup/finish' : 'shell/setup/next')}
          </Button>
        </Row>
      </Row>
    </Page>
  );
}
