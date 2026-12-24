'use client';

import { forwardRef, type ReactNode } from 'react';
import {
  FileTrigger as AriaFileTrigger,
  DropZone as AriaDropZone,
  Text,
  type FileTriggerProps,
  type DropZoneProps as AriaDropZoneProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { hasFieldMessage } from '../../lib/fieldMessage';

export type { FileTriggerProps };

/**
 * Wraps a `<Button>` so it opens the file dialog.
 *
 * A styled `<input type="file">` is the usual approach and the usual bug —
 * this keeps a real button, with real focus and keyboard behaviour, and drives
 * the hidden input for it.
 *
 * ```tsx
 * <FileTrigger onSelect={handle}><Button>Choose files…</Button></FileTrigger>
 * ```
 */
export function FileTrigger(props: FileTriggerProps) {
  return <AriaFileTrigger {...props} />;
}

export interface DropZoneProps extends Omit<AriaDropZoneProps, 'children' | 'className'> {
  /** Headline inside the zone; it also names the zone for assistive technology. */
  label?: ReactNode;
  /** Small print — accepted types, size limit. */
  description?: ReactNode;
  /** Usually a `<FileTrigger>` wrapping a button, so there is a keyboard route in. */
  children?: ReactNode;
  className?: string;
}

/**
 * A drag-and-drop target for files.
 *
 * Drag and drop alone is unusable by keyboard, so always pass a `FileTrigger`
 * as `children` — React Aria makes the zone itself focusable and pasteable,
 * but the visible button is what most people will reach for.
 */
export const DropZone = forwardRef<HTMLDivElement, DropZoneProps>(function DropZone(
  { label, description, children, className, ...rest },
  ref,
) {
  const help = description;
  return (
    <AriaDropZone {...rest} ref={ref} className={cn('dhk-dropzone', className)}>
      {label != null && <Text slot="label">{label}</Text>}
      {children}
      {hasFieldMessage(help) && <span className="dhk-dropzone__hint">{help}</span>}
    </AriaDropZone>
  );
});
