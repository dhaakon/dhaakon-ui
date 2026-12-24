import { createRef, useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

/** The page strip as text: numbers, and "…" for a gap. */
function strip() {
  const pages = screen.getByRole('navigation').querySelector('.dhk-pagination__pages')!;
  return Array.from(pages.children)
    .slice(1, -1)
    .map((node) => node.textContent!.trim());
}

describe('Pagination', () => {
  it('keeps the strip the same length on every page, so the buttons do not move under the pointer', () => {
    const lengths = new Set<number>();
    const { rerender } = render(<Pagination page={1} pageCount={20} onPageChange={() => {}} />);
    for (let page = 1; page <= 20; page++) {
      rerender(<Pagination page={page} pageCount={20} onPageChange={() => {}} />);
      lengths.add(strip().length);
    }
    expect([...lengths]).toEqual([7]);
  });

  it('never hides a single page behind an ellipsis', () => {
    const { rerender } = render(<Pagination page={4} pageCount={20} onPageChange={() => {}} />);
    expect(strip()).toEqual(['1', '2', '3', '4', '5', '…', '20']);
    rerender(<Pagination page={10} pageCount={20} onPageChange={() => {}} />);
    expect(strip()).toEqual(['1', '…', '9', '10', '11', '…', '20']);
    rerender(<Pagination page={17} pageCount={20} onPageChange={() => {}} />);
    expect(strip()).toEqual(['1', '…', '16', '17', '18', '19', '20']);
    rerender(<Pagination page={2} pageCount={7} onPageChange={() => {}} />);
    expect(strip()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('shows an out-of-range page as the nearest real one', () => {
    const { rerender } = render(<Pagination page={30} pageCount={24} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Page 24' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Page 24 of 24')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true');
    rerender(<Pagination page={0} pageCount={24} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('treats no pages as one empty page', () => {
    render(<Pagination page={1} pageCount={0} onPageChange={() => {}} />);
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('moves between pages and does not report a change to the page already shown', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={5} pageCount={9} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    await user.click(screen.getByRole('button', { name: 'Page 9' }));
    await user.click(screen.getByRole('button', { name: 'Page 5' }));
    expect(onPageChange.mock.calls).toEqual([[6], [4], [9]]);
  });

  it('keeps focus on the button that has just reached the end', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    function Example() {
      const [page, setPage] = useState(2);
      return <Pagination page={page} pageCount={3} onPageChange={(next) => { onPageChange(next); setPage(next); }} />;
    }
    render(<Example />);
    const next = screen.getByRole('button', { name: 'Next page' });
    next.focus();
    await user.keyboard('{Enter}');
    expect(next).toHaveFocus();
    // Not `disabled`, which would drop the focus in a browser. It says so and does nothing.
    expect(next).toBeEnabled();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Enter}');
    expect(onPageChange.mock.calls).toEqual([[3]]);
    expect(screen.getByRole('button', { name: 'Previous page' })).not.toHaveAttribute('aria-disabled');
  });

  it('pages a cursor source whose length is unknown', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination compact page={3} pageCount={Infinity} onPageChange={onPageChange} />);
    expect(screen.getByText('Page 3')).toBeInTheDocument();
    expect(screen.queryByText(/Infinity/)).not.toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(next).toBeEnabled();
    await user.click(next);
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('takes its wording from the caller, for other languages', () => {
    render(
      <Pagination
        page={2}
        pageCount={3}
        onPageChange={() => {}}
        aria-label="Pagination des services"
        summary="2 / 3"
        labels={{ previous: 'Page précédente', next: 'Page suivante', page: (n) => `Page ${n} sur 3` }}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'Pagination des services' });
    expect(within(nav).getByRole('button', { name: 'Page précédente' })).toBeEnabled();
    expect(within(nav).getByRole('button', { name: 'Page suivante' })).toBeEnabled();
    expect(within(nav).getByRole('button', { name: 'Page 2 sur 3' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByText('2 / 3')).toBeInTheDocument();
  });
});

describe('Pagination ref', () => {
  it('forwards its ref to the navigation landmark', () => {
    const ref = createRef<HTMLElement>();
    render(<Pagination ref={ref} page={1} pageCount={3} onPageChange={() => {}} />);
    expect(ref.current).toBe(screen.getByRole('navigation', { name: 'Pagination' }));
  });
});
