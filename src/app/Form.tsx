import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface FormSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  /** Put the heading above the fields instead of beside them. */
  stacked?: boolean;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  children: ReactNode;
}

/**
 * A titled block of form fields, heading beside the inputs.
 *
 * The fields are a group named by the title and described by the description,
 * so "General, group" is announced on the way into its first field. The
 * two-column split collapses to stacked under 760px — a 18rem description
 * column beside a 12rem input is worse than either alone.
 */
export const FormSection = forwardRef<HTMLElement, FormSectionProps>(function FormSection({
  title,
  description,
  stacked,
  headingLevel = 3,
  className,
  children,
  ...rest
}, ref) {
  const id = useId();
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <section
      ref={ref}
      className={cn('dhk-formsection', stacked && 'dhk-formsection--stacked', className)}
      {...rest}
    >
      <div>
        <Heading className="dhk-formsection__title" id={`${id}-title`}>{title}</Heading>
        {description != null && <p className="dhk-formsection__desc" id={`${id}-desc`}>{description}</p>}
      </div>
      <div
        className="dhk-formsection__fields"
        role="group"
        aria-labelledby={`${id}-title`}
        aria-describedby={description != null ? `${id}-desc` : undefined}
      >
        {children}
      </div>
    </section>
  );
});

/** Ids of a `SettingRow`'s title and description, ready to spread onto its control. */
export interface SettingRowLabelling {
  'aria-labelledby': string;
  'aria-describedby'?: string;
}

export interface SettingRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Text, not a heading: the heading belongs on the `FormSection` around the rows. */
  title: ReactNode;
  description?: ReactNode;
  /**
   * The control — a `<Switch>`, `<Select>`, or a `<Button>`. Pass a function to
   * receive the row's labelling and spread it onto the control, so the visible
   * title is also its accessible name:
   * `control={(labelling) => <Switch {...labelling} />}`.
   */
  control: ReactNode | ((labelling: SettingRowLabelling) => ReactNode);
}

/**
 * Label, explanation and one control on a ruled row — the settings-page
 * workhorse.
 *
 * The title is only text beside the control unless you connect them: use the
 * function form of `control`, or give the control its own label.
 */
export const SettingRow = forwardRef<HTMLDivElement, SettingRowProps>(function SettingRow({ title, description, control, className, ...rest }, ref) {
  const id = useId();
  const labelling: SettingRowLabelling = {
    'aria-labelledby': `${id}-title`,
    'aria-describedby': description != null ? `${id}-desc` : undefined,
  };
  return (
    <div ref={ref} className={cn('dhk-settingrow', className)} {...rest}>
      <div className="dhk-settingrow__text">
        <div className="dhk-settingrow__title" id={`${id}-title`}>{title}</div>
        {description != null && <p className="dhk-settingrow__desc" id={`${id}-desc`}>{description}</p>}
      </div>
      <div className="dhk-settingrow__control">{typeof control === 'function' ? control(labelling) : control}</div>
    </div>
  );
});
