import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description and actions, and forwards its ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<EmptyState ref={ref} data-testid="empty" title="No teams yet" description="A team gets its own board." actions={<button>Create a team</button>} />);
    expect(ref.current).toBe(screen.getByTestId('empty'));
    expect(ref.current).toHaveTextContent('No teams yet');
    expect(screen.getByText('A team gets its own board.')).toHaveClass('dhk-empty__desc');
    expect(screen.getByRole('button', { name: 'Create a team' })).toBeInTheDocument();
  });
});
