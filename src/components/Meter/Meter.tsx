'use client';

import { type ReactNode } from 'react';
import { Label, Meter as AriaMeter, type MeterProps as AriaMeterProps } from 'react-aria-components';
import { cn } from '../../lib/cn';

export interface MeterProps extends Omit<AriaMeterProps, 'children' | 'className'> {
  label?: ReactNode;
  showValue?: boolean;
  /** Fraction of the range (0–1) from which the fill turns warning. Default 0.75. */
  warnAt?: number;
  /** Fraction of the range (0–1) from which the fill turns critical. Default 0.9. */
  criticalAt?: number;
  className?: string;
}

/**
 * A static measurement within a known range — disk used, quota consumed,
 * memory pressure.
 *
 * Not `Progress`: that reports a task advancing towards completion, and
 * screen readers describe the two differently. If it will not finish, it is a
 * meter.
 */
export function Meter({
  label,
  showValue = true,
  warnAt = 0.75,
  criticalAt = 0.9,
  className,
  ...rest
}: MeterProps) {
  return (
    <AriaMeter
      {...rest}
      className={cn('dhk-meter', className)}
      render={(meterProps, values) => {
        const f = values.percentage / 100;
        const props = {
          ...meterProps,
          // Normalize RAC's legacy progressbar fallback to the standard meter role.
          role: 'meter',
          // On the root, where the stylesheet (`.dhk-meter[data-level=…]`) and
          // a consumer's own selectors look for it.
          'data-level': f >= criticalAt ? 'critical' : f >= warnAt ? 'warning' : 'ok',
        };
        return rest.render ? rest.render(props, values) : <div {...props} />;
      }}
    >
      {({ percentage, valueText }) => (
        <>
          {(label != null || showValue) && (
            <div className="dhk-meter__head">
              {label != null && <Label className="dhk-meter__label">{label}</Label>}
              {showValue && <span className="dhk-meter__value">{valueText}</span>}
            </div>
          )}
          <div className="dhk-meter__track">
            <div className="dhk-meter__fill" style={{ width: `${percentage}%` }} />
          </div>
        </>
      )}
    </AriaMeter>
  );
}
