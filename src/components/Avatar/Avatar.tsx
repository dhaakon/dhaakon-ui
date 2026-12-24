'use client';

import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Image URL. Falls back to initials if it fails to load or is absent. */
  src?: string;
  /** Full name — the accessible name, and the source of the initials. */
  name?: string;
  /** Override the derived initials. */
  initials?: string;
  /** Default `md`, or the enclosing `AvatarGroup`'s size. */
  size?: AvatarSize;
  /** Square instead of circular. */
  square?: boolean;
  status?: AvatarStatus;
  /** How `status` is announced. Defaults to the status value; pass a translation. */
  statusLabel?: string;
  /** Replaces initials when there is no image (e.g. an icon). */
  fallback?: ReactNode;
}

const GroupSizeContext = createContext<AvatarSize | undefined>(undefined);

/** First letters of the first and last word: "David Poyner" → "DP". */
function initialsFrom(name: string): string {
  // Split by code point so astral letters and emoji are not cut in half.
  const parts = name.trim().split(/\s+/).filter(Boolean).map((part) => Array.from(part));
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).join('');
  return parts[0][0] + parts[parts.length - 1][0];
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { src, name, initials, size, square, status, statusLabel, fallback, className, ...rest },
  ref,
) {
  const groupSize = useContext(GroupSizeContext);
  // Remember which URL failed, so a later `src` gets its own attempt.
  const [failedSrc, setFailedSrc] = useState<string>();
  const showImage = src != null && src !== failedSrc;
  const text = initials ?? (name ? initialsFrom(name) : '');
  // The dot is colour alone, so the status is spoken as part of the name.
  const label =
    rest['aria-label'] ??
    ([name, status != null ? (statusLabel ?? status) : undefined].filter(Boolean).join(', ') || undefined);
  const named = label != null || rest['aria-labelledby'] != null;

  return (
    <span
      ref={ref}
      className={cn('dhk-avatar', `dhk-avatar--${size ?? groupSize ?? 'md'}`, square && 'dhk-avatar--square', className)}
      // One image with one name. Without a name there is nothing to call it,
      // so no role is claimed and initials are left as readable text.
      role={named ? 'img' : undefined}
      {...rest}
      aria-label={label}
    >
      {showImage ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : (
        (fallback ?? <span aria-hidden={named || undefined}>{text}</span>)
      )}
      {status != null && <span className="dhk-avatar__status" data-status={status} />}
    </span>
  );
});

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Show at most this many, then a "+N" chip. */
  max?: number;
  /** Size of the "+N" chip and of every avatar that does not set its own. */
  size?: AvatarSize;
  /** Accessible name of the "+N" chip. Default `(n) => `${n} more``. */
  overflowLabel?: (count: number) => string;
  children: ReactNode;
}

/** Rendered children only: arrays and fragments flattened, `false`/`null` dropped. */
function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children)
      : [child],
  );
}

/** Overlapping stack of avatars with an overflow count. */
export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(
  { max, size, overflowLabel = (count) => `${count} more`, className, children, ...rest },
  ref,
) {
  const all = flatten(children);
  const shown = max != null ? all.slice(0, Math.max(0, max)) : all;
  const overflow = all.length - shown.length;

  return (
    <div ref={ref} className={cn('dhk-avatar-group', className)} {...rest}>
      <GroupSizeContext.Provider value={size}>
        {shown}
        {overflow > 0 && <Avatar initials={`+${overflow}`} aria-label={overflowLabel(overflow)} />}
      </GroupSizeContext.Provider>
    </div>
  );
});
