import { flushSync } from 'react-dom';

/**
 * Makes a form reset happen in the order it does in a browser. There, React
 * renders what the `reset` listeners changed before the browser resets the
 * controls; jsdom resets them first, so React repairs whatever went wrong.
 */
export function renderBeforeReset(form: HTMLFormElement): void {
  form.addEventListener('reset', () => flushSync(() => {}));
}
