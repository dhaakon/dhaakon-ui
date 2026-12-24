'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  TooltipTrigger,
  Tooltip as AriaTooltip,
  OverlayArrow,
  type TooltipProps as AriaTooltipProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';

export interface TooltipProps
  extends Omit<AriaTooltipProps, 'children' | 'className' | 'isOpen' | 'defaultOpen' | 'onOpenChange'> {
  /**
   * The element the tooltip describes. It must be a kit or React Aria control
   * (`Button`, `Link`, …): a plain element has nothing to hand focus and hover
   * events to the tooltip, and nothing would open.
   */
  children: ReactNode;
  /**
   * Tooltip body. Keep it short — it is not focusable, so no links inside.
   * With nothing to show (`null`, `undefined`, `false`, `''`) no tooltip opens,
   * and one that is open closes. The trigger stays as it is, focus included.
   */
  content: ReactNode;
  /** ms before it opens on hover. Default 700 for the first, instant after. */
  delay?: number;
  /** ms before it closes after the pointer leaves. Default 500. */
  closeDelay?: number;
  /** Controlled open state. */
  isOpen?: boolean;
  defaultOpen?: boolean;
  /** Called when hover, focus or Escape opens or closes the tooltip. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Never open — e.g. while the trigger's menu is showing. */
  isDisabled?: boolean;
  arrow?: boolean;
  className?: string;
}

/**
 * Hover/focus hint. React Aria handles the warmup delay, touch suppression,
 * and `aria-describedby` wiring.
 *
 * Never put essential information or interactive content here — tooltips are
 * unreachable by touch and vanish on blur.
 */
export function Tooltip({
  children,
  content,
  delay = 700,
  closeDelay,
  isOpen,
  defaultOpen,
  onOpenChange,
  isDisabled,
  placement = 'top',
  arrow = true,
  // Room for the arrow, so it points at the trigger instead of covering its edge.
  offset = arrow ? 6 : 4,
  className,
  ...rest
}: TooltipProps) {
  // `content={reason}` with no reason would otherwise open an empty bubble. Only
  // the bubble is left out: without the trigger around it, `children` would be
  // mounted anew, and lose focus, whenever a reason comes or goes.
  const isEmpty = content == null || content === false || content === '';
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? false);
  const wantsOpen = isOpen ?? ownOpen;
  function setOpen(next: boolean) {
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  // Running out of words closes it, as far as its owner is concerned too. Else it
  // would open again by itself, over a pointer long gone, with the next words.
  const wasShown = useRef(false);
  useEffect(() => {
    if (wasShown.current && wantsOpen && isEmpty) setOpen(false);
    wasShown.current = wantsOpen && !isEmpty;
  });

  return (
    // Open state belongs to the trigger: it is what hover and focus drive.
    // Handed to the tooltip instead, `onOpenChange` would never be called.
    <TooltipTrigger
      delay={delay}
      closeDelay={closeDelay}
      isOpen={wantsOpen && !isEmpty}
      onOpenChange={setOpen}
      isDisabled={isDisabled || isEmpty}
    >
      {children}
      {!isEmpty && (
        <AriaTooltip {...rest} placement={placement} offset={offset} className={cn('dhk-tooltip', className)}>
          {arrow && (
            <OverlayArrow className="dhk-tooltip__arrow">
              <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden>
                <path d="M0 0 L4 4 L8 0 Z" />
              </svg>
            </OverlayArrow>
          )}
          {content}
        </AriaTooltip>
      )}
    </TooltipTrigger>
  );
}
