'use client';

import { forwardRef, type ReactNode } from 'react';
import {
  ColorPicker as AriaColorPicker,
  ColorArea,
  ColorSlider,
  ColorField as AriaColorField,
  ColorSwatch as AriaColorSwatch,
  ColorThumb,
  SliderTrack,
  Group,
  Input as AriaInput,
  Button as AriaButton,
  DialogTrigger,
  Popover,
  Dialog,
  type ColorPickerProps as AriaColorPickerProps,
  type ColorFieldProps as AriaColorFieldProps,
  type ColorSwatchProps as AriaColorSwatchProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { ControlLabel, ControlMessages, invalidFrom } from '../Field/ControlParts';

export interface ColorSwatchProps extends Omit<AriaColorSwatchProps, 'className'> {
  className?: string;
}

/** A solid chip of colour. Checkerboards automatically behind transparency. */
export const ColorSwatch = forwardRef<HTMLDivElement, ColorSwatchProps>(function ColorSwatch(
  { className, ...rest },
  ref,
) {
  return <AriaColorSwatch {...rest} ref={ref} className={cn('dhk-colorswatch', className)} />;
});

export interface ColorFieldProps extends Omit<AriaColorFieldProps, 'children' | 'className'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Error message; also flips the control into its invalid state. */
  errorMessage?: ReactNode;
  className?: string;
}

/** A hex input that parses and normalises what is typed. */
export const ColorField = forwardRef<HTMLDivElement, ColorFieldProps>(function ColorField(
  { label, description, errorMessage, className, ...rest },
  ref,
) {
  return (
    <AriaColorField
      {...rest}
      ref={ref}
      isInvalid={invalidFrom(rest.isInvalid, errorMessage)}
      className={cn('dhk-field', className)}
    >
      {label != null && <ControlLabel isRequired={rest.isRequired}>{label}</ControlLabel>}
      <Group className="dhk-searchfield__box">
        <AriaInput />
      </Group>
      <ControlMessages description={description} errorMessage={errorMessage} />
    </AriaColorField>
  );
});

export interface ColorPickerProps extends Omit<AriaColorPickerProps, 'children'> {
  /** Text beside the swatch on the trigger. A string also names the popover. */
  label?: ReactNode;
  /** Accessible name of the hex field inside the popover. */
  hexLabel?: string;
  /** Class for the trigger button. */
  className?: string;
}

/**
 * Swatch trigger, saturation/brightness area, hue and alpha sliders, hex field.
 *
 * The area is a real 2-D slider — arrow keys move it in both axes and the
 * current colour is announced, which a canvas-and-mousedown implementation
 * cannot do. `value` accepts a CSS colour string; `onChange` receives a
 * `Color` (`color.toString('hex')`). The ref is the trigger button.
 */
export const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(function ColorPicker(
  { label, hexLabel = 'Hex color', className, ...rest },
  ref,
) {
  return (
    <AriaColorPicker {...rest}>
      <DialogTrigger>
        <AriaButton
          ref={ref}
          className={cn('dhk-btn', 'dhk-btn--outline', className)}
          style={{ gap: 'var(--dhk-space-3)' }}
        >
          <ColorSwatch />
          {label}
        </AriaButton>
        <Popover className="dhk-popover" placement="bottom start">
          {/* Named by the label when it is text; otherwise by the trigger, whose
              name is the current colour in the user's language. */}
          <Dialog className="dhk-colorpicker__panel" aria-label={typeof label === 'string' ? label : undefined}>
            <ColorArea
              className="dhk-colorarea"
              colorSpace="hsb"
              xChannel="saturation"
              yChannel="brightness"
            >
              <ColorThumb className="dhk-colorthumb" />
            </ColorArea>
            <ColorSlider className="dhk-colorslider" colorSpace="hsb" channel="hue">
              <SliderTrack className="dhk-colorslider__track">
                <ColorThumb className="dhk-colorthumb" />
              </SliderTrack>
            </ColorSlider>
            <ColorSlider className="dhk-colorslider" channel="alpha">
              <SliderTrack className="dhk-colorslider__track">
                <ColorThumb className="dhk-colorthumb" />
              </SliderTrack>
            </ColorSlider>
            <div className="dhk-colorfield__row">
              <ColorSwatch />
              <ColorField aria-label={hexLabel} />
            </div>
          </Dialog>
        </Popover>
      </DialogTrigger>
    </AriaColorPicker>
  );
});
