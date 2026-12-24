'use client';

import { forwardRef, type ReactNode } from 'react';
import { Switch as AriaSwitch, type SwitchProps as AriaSwitchProps } from 'react-aria-components';
import { cn } from '../../lib/cn';

export interface SwitchProps extends Omit<AriaSwitchProps, 'children' | 'className'> {
  /** The label. Omit it only together with an `aria-label`. */
  children?: ReactNode;
  className?: string;
  /** Put the label before the track. */
  labelPosition?: 'start' | 'end';
}

/**
 * On/off toggle. A square knob on a hairline track — a pill would be the only
 * rounded control in the system.
 *
 * Use for state that applies immediately; use `Checkbox` inside a form that is
 * submitted.
 */
export const Switch = forwardRef<HTMLLabelElement, SwitchProps>(function Switch(
  { children, className, labelPosition = 'end', ...rest },
  ref,
) {
  const track = (
    <span className="dhk-switch__track" aria-hidden>
      <span className="dhk-switch__thumb" />
    </span>
  );
  const label = children != null && <span className="dhk-switch__label">{children}</span>;
  return (
    <AriaSwitch
      {...rest}
      ref={ref}
      data-label-position={labelPosition}
      className={cn('dhk-switch', className)}
    >
      {labelPosition === 'start' ? <>{label}{track}</> : <>{track}{label}</>}
    </AriaSwitch>
  );
});
