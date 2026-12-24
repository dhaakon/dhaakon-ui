'use client';

import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../components/Button/Button';
import { cn } from '../lib/cn';
import { useMergedRef } from './mergeRefs';

export interface CodeSnippetProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'onCopy' | 'children'> {
  code: string;
  title?: string;
  /** Informational language label, not a claim of parsing or syntax highlighting. */
  language?: string;
  showLineNumbers?: boolean;
  maxHeight?: number | string;
  /** Called only after the clipboard write succeeds. */
  onCopy?: (code: string) => void;
  /** Level of the title heading. Default 3. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * `navigator.clipboard` only exists in secure contexts, so on a plain-http
 * origin (a LAN or tailnet host) it is undefined. The selection-based command
 * still works there. The helper lives inside `host` so a surrounding focus trap
 * (a modal, a drawer) does not pull focus away before the copy runs.
 */
function copyBySelection(text: string, host: HTMLElement | null): boolean {
  if (!host || typeof document.execCommand !== 'function') return false;
  const previous = document.activeElement as HTMLElement | null;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.setAttribute('aria-hidden', 'true');
  area.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0;inline-size:1px;block-size:1px;opacity:0;';
  host.append(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    previous?.focus?.({ preventScroll: true });
  }
}

type CopyStatus = 'idle' | 'copying' | 'copied' | 'failed';

const IDLE: { status: CopyStatus } = { status: 'idle' };
/** How long the button and the status line say it was copied, in ms. */
const COPIED_FOR = 3000;

/** Plain-text code, never injected HTML; exact-source copy with a visible failure state. */
export const CodeSnippet = forwardRef<HTMLElement, CodeSnippetProps>(function CodeSnippet({
  code,
  title = 'Code snippet',
  language = 'text',
  showLineNumbers = true,
  maxHeight = 400,
  onCopy,
  headingLevel = 3,
  className,
  ...rest
}, ref) {
  const titleId = useId();
  const sectionRef = useRef<HTMLElement | null>(null);
  const setRefs = useMergedRef(sectionRef, ref);
  // An object, so that copying again while it says "Copied" starts its time over.
  const [state, setState] = useState(IDLE);
  const { status } = state;
  const generation = useRef(0);
  useEffect(() => {
    generation.current += 1;
    setState(IDLE);
    return () => { generation.current += 1; };
  }, [code]);
  // Back to "Copy" after a while: the clipboard moves on, and a status line that
  // never clears has nothing new to announce the second time.
  useEffect(() => {
    if (state.status !== 'copied') return;
    const timer = setTimeout(() => setState(IDLE), COPIED_FOR);
    return () => clearTimeout(timer);
  }, [state]);
  const label = status === 'copied' ? 'Copied' : status === 'copying' ? 'Copying…' : 'Copy';
  const Heading = `h${headingLevel}` as 'h3';

  async function copy() {
    // Pressed again while the browser asks for permission. The button is not
    // disabled meanwhile, because that would take focus from it.
    if (status === 'copying') return;
    const attempt = ++generation.current;
    setState({ status: 'copying' });
    let copied = false;
    try {
      if (typeof globalThis.navigator?.clipboard?.writeText === 'function') {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      // Denied or unavailable: fall through to the selection-based copy.
    }
    if (attempt !== generation.current) return;
    if (!copied) copied = copyBySelection(code, sectionRef.current);
    if (!copied) {
      setState({ status: 'failed' });
      return;
    }
    setState({ status: 'copied' });
    onCopy?.(code);
  }

  return (
    <section {...rest} ref={setRefs} className={cn('dhk-code', className)} aria-labelledby={titleId}>
      <header className="dhk-code__header">
        <Heading id={titleId}>{title}</Heading>
        <span className="dhk-code__language">{language}</span>
        <Button variant="ghost" size="sm" onClick={copy} aria-label={`${label} ${title}`}>
          {label}
        </Button>
      </header>
      <div className="dhk-code__scroll" style={{ maxHeight }} tabIndex={0} role="region" aria-label={`${title} source`}>
        {showLineNumbers && <pre aria-hidden="true" className="dhk-code__numbers">{code.split('\n').map((_, i) => i + 1).join('\n')}</pre>}
        <pre className="dhk-code__source"><code>{code}</code></pre>
      </div>
      <p className="dhk-code__status" role="status">
        {status === 'copied' ? 'Source copied to clipboard.' : status === 'failed' ? 'Clipboard unavailable. Select the source text to copy it manually.' : '\u00a0'}
      </p>
    </section>
  );
});
