import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeSnippet } from './CodeSnippet';

describe('CodeSnippet', () => {
  it('renders source as text and copies the exact untrimmed source', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const onCopy = vi.fn();
    const source = '  <script>danger()</script>\n';
    const { container } = render(<CodeSnippet title="config.xml" code={source} onCopy={onCopy} />);
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('code')?.textContent).toBe(source);
    await user.click(screen.getByRole('button', { name: 'Copy config.xml' }));
    expect(write).toHaveBeenCalledWith(source);
    expect(onCopy).toHaveBeenCalledWith(source);
    expect(screen.getByRole('status')).toHaveTextContent('Source copied');
  });

  it('reports clipboard failure without falsely reporting success', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Denied'));
    const onCopy = vi.fn();
    render(<CodeSnippet code="{}" onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy Code snippet' }));
    expect(screen.getByRole('status')).toHaveTextContent('Clipboard unavailable');
    expect(onCopy).not.toHaveBeenCalled();
  });

  it('ignores a stale clipboard completion when the displayed source changes', async () => {
    const user = userEvent.setup();
    let finish: (() => void) | undefined;
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    const onCopy = vi.fn();
    const { rerender } = render(<CodeSnippet code="old" onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy Code snippet' }));
    rerender(<CodeSnippet code="new" onCopy={onCopy} />);
    finish?.();
    await waitFor(() => expect(screen.getByRole('button')).toHaveTextContent('Copy'));
    expect(onCopy).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).not.toHaveTextContent('Source copied');
  });

  it('still copies where the async clipboard does not exist, such as a plain-http origin', async () => {
    const user = userEvent.setup();
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    let copied: string | null = null;
    // jsdom has no execCommand; real browsers copy the current selection.
    const exec = vi.fn(() => { copied = (document.activeElement as HTMLTextAreaElement).value; return true; });
    (document as unknown as { execCommand: unknown }).execCommand = exec;
    try {
      const onCopy = vi.fn();
      const source = '  indented\n\ttabbed\n';
      render(<CodeSnippet title="config" code={source} onCopy={onCopy} />);
      const button = screen.getByRole('button', { name: 'Copy config' });
      await user.click(button);
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Source copied'));
      expect(exec).toHaveBeenCalledWith('copy');
      expect(copied).toBe(source);
      expect(onCopy).toHaveBeenCalledWith(source);
      // The helper textarea is gone and focus is back on the button.
      expect(document.querySelector('textarea')).toBeNull();
      expect(button).toHaveFocus();
    } finally {
      delete (document as unknown as { execCommand?: unknown }).execCommand;
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else delete (navigator as unknown as { clipboard?: unknown }).clipboard;
    }
  });

  it('keeps focus on its button while copying, and copies once however often it is pressed', async () => {
    const user = userEvent.setup();
    let finish: (() => void) | undefined;
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<CodeSnippet title="config" code="{}" />);
    await user.tab();
    await user.keyboard('{Enter}');
    // Disabled for even a moment, the button would lose focus in a browser. jsdom keeps it, so check the cause.
    expect(screen.getByRole('button', { name: 'Copying… config' })).toBeEnabled();
    expect(screen.getByRole('button')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(write).toHaveBeenCalledTimes(1);
    await act(async () => { finish?.(); });
    expect(screen.getByRole('button', { name: 'Copied config' })).toHaveFocus();
  });

  it('goes back to "Copy" after a while, so that the next copy is announced again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ delay: null });
      vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
      render(<CodeSnippet title="config" code="{}" />);
      await user.click(screen.getByRole('button', { name: 'Copy config' }));
      await act(async () => {});
      expect(screen.getByRole('status')).toHaveTextContent('Source copied');
      act(() => { vi.advanceTimersByTime(2000); });
      // Copying again starts the time over.
      await user.click(screen.getByRole('button', { name: 'Copied config' }));
      await act(async () => {});
      act(() => { vi.advanceTimersByTime(2000); });
      expect(screen.getByRole('button')).toHaveTextContent('Copied');
      act(() => { vi.advanceTimersByTime(1500); });
      expect(screen.getByRole('button', { name: 'Copy config' })).toHaveTextContent('Copy');
      expect(screen.getByRole('status')).not.toHaveTextContent('Source copied');
    } finally {
      vi.useRealTimers();
    }
  });

  it('passes attributes to its section and lets the page choose the heading level', () => {
    render(<CodeSnippet code="{}" title="Manifest" headingLevel={4} id="manifest" data-testid="snippet" className="mine" />);
    expect(screen.getByTestId('snippet')).toHaveAttribute('id', 'manifest');
    expect(screen.getByTestId('snippet')).toHaveClass('dhk-code', 'mine');
    expect(screen.getByRole('heading', { level: 4, name: 'Manifest' })).toBeInTheDocument();
  });
});
