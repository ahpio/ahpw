import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Button, CopyButton, Row } from '../../ui/index.js';
import { NOTIFICATIONS } from './registry.js';
import { getNotifications } from './context.js';
import { TOAST_CORNER } from './settings.js';
import type { Notification, NotificationAnimation, NotificationTone } from './types.js';
import { EMOJIcon } from '../../resources/emojis.js';
import { plural } from '../../i18n/locales.js';
import './toaster.css';

/** Each tone's default icon. */
const TONE_ICON: Record<NotificationTone, string> = {
  info: EMOJIcon.info,
  success: EMOJIcon.check,
  warning: EMOJIcon.warning,
  danger: EMOJIcon.error,
};

/** How many show before the rest fold into a "more" line. */
const VISIBLE = 4;

export interface ToasterProps {
  /** The arrival for entries that do not name one. */
  animation?: NotificationAnimation;
}

/** The notifications on screen, stacked in the person's corner, bottom right by default, newest nearest it. */
export function Toaster({ animation = 'slide-up' }: ToasterProps): ReactElement | null {
  const scena = useScena();
  const { t } = useI18n();
  const list = useStore<Notification[]>(NOTIFICATIONS) ?? [];
  const [expanded, setExpanded] = useState(false);
  useStore(TOAST_CORNER.path);
  const corner = TOAST_CORNER.read(scena.store);
  if (list.length === 0) return null;
  const shown = expanded ? list : list.slice(0, VISIBLE);
  const hidden = list.length - shown.length;
  // The newest nearest the corner: at the bottom of a bottom corner's stack, at the top of a top one's.
  const top = corner.startsWith('top');
  const more = hidden > 0 ? <Button variant="quiet" onClick={() => setExpanded(true)}>{t('shell/notify/more', { count: hidden })}</Button> : null;
  return (
    <div className="web-toasts" data-corner={corner} role="region" aria-label={t('shell/notify/region')}>
      {top ? null : more}
      {(top ? shown : [...shown].reverse()).map((notification) => (
        <Toast key={notification.id} notification={notification} animation={notification.animation ?? animation} />
      ))}
      {top ? more : null}
    </div>
  );
}

/** A failure as one text to paste in a report: its title, what it says, and its details, whether shown or not. */
export function failureText(notification: Pick<Notification, 'title' | 'description' | 'detail'>): string {
  return [notification.title, notification.description, notification.detail].filter((part) => part !== undefined && part !== '').join('\n\n');
}

function Toast({ notification, animation }: { notification: Notification; animation: NotificationAnimation }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const [showDetail, setShowDetail] = useState(false);
  const id = notification.id;
  const close = (): void => getNotifications().dismiss(id);

  // Open details hold it for as long as they are open, whatever the pointer does.
  useEffect(() => {
    if (!showDetail) return;
    const notifications = getNotifications();
    notifications.hold(id);
    return () => notifications.release(id);
  }, [id, showDetail]);

  const enter = (): void => getNotifications().hold(id);
  const leave = (): void => {
    if (!showDetail) getNotifications().release(id);
  };

  // A click on the toast hides it, but not one on its buttons or details, nor
  // one that ends a selection: its text stays easy to copy.
  const clicked = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target instanceof Element && event.target.closest('button, a, pre, input, textarea') !== null) return;
    if ((window.getSelection()?.toString() ?? '') !== '') return;
    close();
  };

  const run = (action: NonNullable<Notification['actions']>[number]): void => {
    void scena.commands.execute(action.command, action.args);
    if (action.dismisses !== false) close();
  };

  return (
    <div
      className="web-toast"
      data-tone={notification.tone}
      data-animation={animation}
      role={notification.dismissAuto === false ? 'alert' : 'status'}
      onMouseEnter={enter}
      onMouseLeave={leave}
      onFocus={enter}
      onBlur={leave}
      onClick={clicked}
    >
      <Row align="center" gap="var(--oo-spacing-sm)">
        <span className="web-toast__icon" data-spinning={notification.icon === EMOJIcon.waiting ? '' : undefined} aria-hidden="true">{notification.icon ?? TONE_ICON[notification.tone]}</span>
        <span className="web-toast__title">{notification.title}</span>
        {notification.count > 1 ? <span className="web-toast__count" title={plural('shell/notify/raised', notification.count)}>{`\u{D7}${notification.count}`}</span> : null}
        {notification.tone === 'danger' ? <CopyButton text={failureText(notification)} label={t('shell/notify/copy')} /> : null}
        <Button variant="quiet" ariaLabel={t('shell/notify/dismiss')} onClick={close}>{EMOJIcon.close}</Button>
      </Row>
      {notification.description === undefined ? null : <p className="web-toast__body">{notification.description}</p>}
      {notification.detail === undefined ? null : (
        <>
          <Button variant="quiet" onClick={() => setShowDetail(!showDetail)}>{showDetail ? t('shell/notify/hideDetails') : t('shell/notify/showDetails')}</Button>
          {showDetail ? <pre className="web-toast__detail">{notification.detail}</pre> : null}
        </>
      )}
      {notification.actions === undefined || notification.actions.length === 0 ? null : (
        <Row wrap gap="var(--oo-spacing-xs)">
          {notification.actions.map((action) => (
            <Button key={action.command} type="button" size="sm" variant="ghost" onClick={() => run(action)}>{action.label}</Button>
          ))}
        </Row>
      )}
    </div>
  );
}
