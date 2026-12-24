import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FeaturedIcon } from './FeaturedIcon';

describe('FeaturedIcon', () => {
  it('is decorative by default', () => {
    const { container } = render(<FeaturedIcon>!</FeaturedIcon>);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('is exposed once it is given a role and a name, as documented', () => {
    render(<FeaturedIcon role="img" aria-label="Warning">!</FeaturedIcon>);
    const icon = screen.getByRole('img', { name: 'Warning' });
    expect(icon).not.toHaveAttribute('aria-hidden');
  });

  it('supports the info tone its siblings have', () => {
    const { container } = render(<FeaturedIcon tone="info">i</FeaturedIcon>);
    expect(container.firstElementChild).toHaveClass('dhk-featured-icon--info');
  });
});

describe('FeaturedIcon ref', () => {
  it('forwards its ref', () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(<FeaturedIcon ref={ref}>!</FeaturedIcon>);
    expect(ref.current).toBe(container.firstElementChild);
  });
});
