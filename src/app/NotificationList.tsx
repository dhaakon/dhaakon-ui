import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface NotificationItem {
  id: string;
  title: ReactNode;
  body?: ReactNode;
  /** Display text — "4m", "Yesterday". */
  time?: ReactNode;
  /** Machine-readable form of `time` (ISO 8601). With it the text is a `<time>`; without it, plain text. */
  dateTime?: string;
  unread?: boolean;
  /** Buttons or links under the body. */
  actions?: ReactNode;
}

export interface NotificationListProps extends HTMLAttributes<HTMLUListElement> {
  items: readonly NotificationItem[];
  label?: string;
  /** Spoken before an unread title. Default "Unread." */
  unreadLabel?: string;
}

/**
 * A read/unread list for a notifications panel.
 *
 * Unread state is carried by an accent dot *and* by weight and background —
 * a dot alone fails for anyone who cannot distinguish it, and the visually
 * hidden "Unread" text means it is announced rather than merely seen.
 */
export const NotificationList = forwardRef<HTMLUListElement, NotificationListProps>(function NotificationList({
  items,
  label = 'Notifications',
  unreadLabel = 'Unread.',
  className,
  ...rest
}, ref) {
  return (
    <ul ref={ref} className={cn('dhk-notiflist', className)} aria-label={label} {...rest}>
      {items.map((n) => (
        <li className="dhk-notif" key={n.id} data-unread={n.unread ? '' : undefined}>
          <span className="dhk-notif__dot" aria-hidden />
          <span className="dhk-notif__title">
            {n.unread && <span className="dhk-sr-only">{unreadLabel} </span>}
            {n.title}
          </span>
          {n.time != null && (n.dateTime
            ? <time className="dhk-notif__time" dateTime={n.dateTime}>{n.time}</time>
            : <span className="dhk-notif__time">{n.time}</span>)}
          {n.body != null && <div className="dhk-notif__body">{n.body}</div>}
          {n.actions != null && <div className="dhk-notif__actions">{n.actions}</div>}
        </li>
      ))}
    </ul>
  );
});
