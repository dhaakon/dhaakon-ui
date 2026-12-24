'use client';

import {
  forwardRef,
  type CSSProperties, type ForwardedRef, type ReactElement, type ReactNode, type RefAttributes,
} from 'react';
import {
  Label,
  Slider as AriaSlider,
  SliderTrack,
  SliderThumb,
  SliderOutput,
  type SliderProps as AriaSliderProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';

export interface SliderProps<T extends number | number[]>
  extends Omit<AriaSliderProps<T>, 'children' | 'className'> {
  label?: ReactNode;
  /** Show the current value beside the label. */
  showValue?: boolean;
  /**
   * Accessible name for each thumb of a multi-thumb slider, in order. A range
   * slider defaults to `['Minimum', 'Maximum']`; pass your own to translate
   * them or to name more than two thumbs. Each is read together with the
   * slider's label ("Minimum Port range"). Ignored for a single thumb.
   */
  thumbLabels?: readonly string[];
  /**
   * Field name for form submission. A range slider submits one value per
   * thumb under the same name (`formData.getAll(name)`).
   */
  name?: string;
  /** Associate the value with a `<form>` elsewhere in the document, by id. */
  form?: string;
  className?: string;
}

const RANGE_LABELS = ['Minimum', 'Maximum'] as const;

/**
 * Numeric range input. Pass an array for `value`/`defaultValue` to get a
 * two-thumb range.
 *
 * Arrow keys step, Home/End jump to the bounds, and the value is announced —
 * all from React Aria. Use `formatOptions` for currency/percent output, and
 * `orientation="vertical"` for a column.
 */
export const Slider = forwardRef(function Slider<T extends number | number[] = number>(
  { label, showValue = true, thumbLabels, name, form, className, ...rest }: SliderProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  return (
    <AriaSlider {...rest} ref={ref} className={cn('dhk-slider', className)}>
      {(label != null || showValue) && (
        <div className="dhk-slider__head">
          {label != null && <Label className="dhk-control-label">{label}</Label>}
          {showValue && <SliderOutput className="dhk-slider__output" />}
        </div>
      )}
      <SliderTrack className="dhk-slider__track">
        {({ state, orientation }) => {
          const count = state.values.length;
          const start = count > 1 ? state.getThumbPercent(0) : 0;
          const end = state.getThumbPercent(count - 1);
          const length = `${(end - start) * 100}%`;
          // Fill from the low end of the scale: inline-start in a row (so it
          // mirrors in RTL), the bottom in a column.
          const fill: CSSProperties = orientation === 'vertical'
            ? { bottom: `${start * 100}%`, height: length }
            : { insetInlineStart: `${start * 100}%`, width: length };
          const names = thumbLabels ?? (count === 2 ? RANGE_LABELS : undefined);
          return (
            <>
              <div className="dhk-slider__fill" style={fill} />
              {state.values.map((_, i) => (
                <SliderThumb
                  key={i}
                  index={i}
                  name={name}
                  form={form}
                  // Without this every thumb of a range is announced by the
                  // group label alone, and the two cannot be told apart.
                  aria-label={count > 1 ? names?.[i] : undefined}
                  className="dhk-slider__thumb"
                />
              ))}
            </>
          );
        }}
      </SliderTrack>
    </AriaSlider>
  );
}) as <T extends number | number[] = number>(
  props: SliderProps<T> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;
