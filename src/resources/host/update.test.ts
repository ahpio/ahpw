import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateWithNotice } from './update.js';

const { confirm, checkUpdate, updateHost, done, warn, failed } = vi.hoisted(() => ({
  confirm: vi.fn(), checkUpdate: vi.fn(), updateHost: vi.fn(), done: vi.fn(), warn: vi.fn(), failed: vi.fn(),
}));

vi.mock('../../shell/notify/index.js', () => ({ confirm }));
vi.mock('../../shell/notify/say.js', () => ({ done, warn, failed }));
vi.mock('../../bridges/update.js', () => ({ checkUpdate, updateHost, mayForceUpdate: () => true, UPDATE_HOST: 'ahp.updateHost' }));

beforeEach(() => {
  for (const one of [confirm, done, warn, failed]) one.mockReset();
  checkUpdate.mockReset().mockResolvedValue({ current: '0.16.0', latest: '0.17.0', may: true });
  updateHost.mockReset().mockResolvedValue({ from: '0.16.0', to: '0.17.0', restarting: true });
});

describe('updating from the page', () => {
  it('checks, asks, and updates nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    await updateWithNotice('h');
    expect(checkUpdate).toHaveBeenCalledWith('h');
    expect(confirm).toHaveBeenCalledOnce();
    expect(updateHost).not.toHaveBeenCalled();
    confirm.mockResolvedValue(true);
    await updateWithNotice('h');
    expect(updateHost).toHaveBeenCalledWith('h', false);
    expect(done).toHaveBeenCalledOnce();
  });

  it('says the host\'s reason when the update may not run, with Update anyway, and asks nothing', async () => {
    checkUpdate.mockResolvedValue({ current: '0.16.0', latest: '0.17.0', may: false, why: 'a turn is running in claude:/a' });
    await updateWithNotice('h');
    expect(confirm).not.toHaveBeenCalled();
    expect(updateHost).not.toHaveBeenCalled();
    const [, said] = warn.mock.calls[0] as [string, { description: string; actions: { args: unknown }[] }];
    expect(said.description).toBe('a turn is running in claude:/a');
    expect(said.actions[0]?.args).toEqual({ host: 'h', force: true });
  });

  it('does not check or ask again for Update anyway', async () => {
    await updateWithNotice('h', true);
    expect(checkUpdate).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
    expect(updateHost).toHaveBeenCalledWith('h', true);
  });

  it('says a failed update in the host\'s words', async () => {
    confirm.mockResolvedValue(true);
    updateHost.mockRejectedValue(new Error('npm could not install'));
    await updateWithNotice('h');
    expect(failed).toHaveBeenCalledOnce();
    expect(done).not.toHaveBeenCalled();
  });
});
