import { forwardRef, useId, type FormHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { LogoMark } from '../components/Logo/Logo';

type FormAttributes = Pick<
  FormHTMLAttributes<HTMLFormElement>,
  'action' | 'method' | 'encType' | 'target' | 'noValidate' | 'autoComplete' | 'onSubmit' | 'name'
>;

export interface LoginPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSubmit'>, FormAttributes {
  brand?: ReactNode;
  /** Mark before the brand. Defaults to the dhaakon monogram; `null` drops it. */
  mark?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** The fields — usually `<Field>` + `<Input>` pairs. */
  children: ReactNode;
  /** Submit button and anything beside it. */
  submit: ReactNode;
  /** Between the fields and the button: "remember me", "forgot password". */
  secondary?: ReactNode;
  /** Under the panel: "No account? Sign up". */
  footer?: ReactNode;
  /** An `<Alert>` for a failed attempt. */
  error?: ReactNode;
  /** Centre it in the viewport. Off when embedding in your own layout. */
  fullPage?: boolean;
  /** Level of the title heading. Default 1. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * A sign-in panel: brand, heading, fields, submit.
 *
 * A real `<form>` with a real submit button, so Enter works and password
 * managers recognise it — the two things a div-and-onClick version breaks.
 * `action`, `method` and the other form attributes go to that form, so it can
 * post without JavaScript; everything else goes to the panel.
 */
export const LoginPanel = forwardRef<HTMLDivElement, LoginPanelProps>(function LoginPanel({
  brand,
  mark = <LogoMark size={20} />,
  title = 'Sign in',
  description,
  children,
  submit,
  secondary,
  footer,
  error,
  fullPage = true,
  headingLevel = 1,
  action,
  method,
  encType,
  target,
  noValidate,
  autoComplete,
  onSubmit,
  name,
  className,
  ...rest
}, ref) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as 'h1';
  const panel = (
    <div ref={ref} {...rest} className={cn('dhk-authpanel', className)}>
      {brand != null && (
        <div className="dhk-authpanel__brand">
          {mark}
          {brand}
        </div>
      )}
      <div>
        <Heading className="dhk-authpanel__title" id={titleId}>{title}</Heading>
        {description != null && <p className="dhk-authpanel__desc">{description}</p>}
      </div>
      {error}
      <form
        className="dhk-authpanel__form"
        aria-labelledby={titleId}
        action={action}
        method={method}
        encType={encType}
        target={target}
        noValidate={noValidate}
        autoComplete={autoComplete}
        name={name}
        onSubmit={onSubmit}
      >
        {children}
        {secondary != null && <div className="dhk-authpanel__row">{secondary}</div>}
        {submit}
      </form>
      {footer != null && <div className="dhk-authpanel__foot">{footer}</div>}
    </div>
  );

  return fullPage ? <div className="dhk-authpage">{panel}</div> : panel;
});
