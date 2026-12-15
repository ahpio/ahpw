import { translate } from '@softov/scena';
import { checkUpdate, mayForceUpdate, updateHost, UPDATE_HOST } from '../../bridges/update.js';
import { confirm } from '../../shell/notify/index.js';
import { done, failed, warn } from '../../shell/notify/say.js';

/** Arguments of `ahp.updateHost`: the host, and whether to update it while a turn is running. */
export interface UpdateArgs {
  host?: string;
  force?: boolean;
}

/**
 * Asks the host whether its update may run, asks the person, then updates it
 * and says so. A refusal is the host's, in its words, with "Update anyway"
 * when forcing could change it, which does not ask again. The bridge connects
 * again on its own once the host is back.
 */
export async function updateWithNotice(host: string, force = false): Promise<void> {
  const anyway = [{ label: translate('host/update/anyway'), command: UPDATE_HOST, args: { host, force: true } satisfies UpdateArgs }];
  if (!force) {
    let checked;
    try {
      checked = await checkUpdate(host);
    } catch (error) {
      failed(translate('host/update/failed'), error);
      return;
    }
    if (!checked.may) {
      warn(translate('host/update/refused', { latest: checked.latest }), { description: checked.why ?? '', actions: anyway, dismissAuto: false });
      return;
    }
    if (!(await confirm({
      title: translate('host/update/confirm', { latest: checked.latest }),
      body: translate('host/update/note', { current: checked.current, latest: checked.latest }),
      confirmLabel: translate('host/update/button'),
    }))) return;
  }
  try {
    const answer = await updateHost(host, force);
    done(translate('host/update/done', { latest: answer.to }));
  } catch (error) {
    failed(translate('host/update/failed'), error, force || !mayForceUpdate(error) ? {} : { actions: anyway, dismissAuto: false });
  }
}
