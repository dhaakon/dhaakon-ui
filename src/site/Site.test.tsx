import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CapabilityIndex } from './CapabilityIndex';
import { DisplayHeading } from './DisplayHeading';
import { FieldNote } from './FieldNote';
import { LogoMarquee } from './LogoMarquee';
import { NumberedItem, NumberedList } from './NumberedList';
import { OfferCard } from './OfferCard';
import { SectionIntro } from './Section';

describe('LogoMarquee', () => {
  const logos = ['Ford', 'Meta', 'Google'];

  it('exposes one real list of the names and hides the repeats that only fill the loop', () => {
    render(<LogoMarquee logos={logos} aria-label="Clients" />);
    const list = screen.getByRole('list', { name: 'Clients' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent?.replace('↗', ''))).toEqual(logos);
    expect(screen.getAllByRole('list')).toHaveLength(1);
    expect(document.querySelectorAll('.dhk-marquee__group[aria-hidden="true"]').length).toBeGreaterThanOrEqual(1);
  });

  it('keeps its speed when the consumer also passes a style', () => {
    render(<LogoMarquee logos={logos} speed={12} style={{ marginTop: 8 }} data-testid="marquee" />);
    const root = screen.getByTestId('marquee');
    expect(root.style.getPropertyValue('--dhk-marquee-duration')).toBe('12s');
    expect(root.style.marginTop).toBe('8px');
  });

  it('can be paused from the keyboard', async () => {
    const user = userEvent.setup();
    render(<LogoMarquee logos={logos} data-testid="marquee" />);
    const toggle = screen.getByRole('button', { name: 'Pause scrolling' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('marquee')).toHaveAttribute('data-paused');
  });

  it('renders nothing to scroll for an empty list', () => {
    render(<LogoMarquee logos={[]} data-testid="marquee" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('FieldNote', () => {
  it('is a labelled note, not one more unnamed complementary landmark per annotation', () => {
    render(<main><FieldNote label="Field note 01.1">Keep the question next to the artifact.</FieldNote><FieldNote label="Field note 01.2">Second.</FieldNote></main>);
    expect(screen.queryAllByRole('complementary')).toHaveLength(0);
    expect(screen.getByRole('note', { name: 'Field note 01.1' })).toHaveTextContent('Keep the question');
    expect(screen.getByRole('note', { name: 'Field note 01.2' })).toBeInTheDocument();
  });
});

describe('NumberedList', () => {
  it('is a list whose size is announced, and passes attributes through', () => {
    render(
      <NumberedList aria-label="Failure signals" data-testid="list" className="mine">
        <NumberedItem index="01" title="One" data-testid="item" className="first">Body one</NumberedItem>
        <NumberedItem index="02" title="Two" />
      </NumberedList>,
    );
    const list = screen.getByRole('list', { name: 'Failure signals' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByTestId('list')).toHaveClass('dhk-numlist', 'mine');
    expect(screen.getByTestId('item')).toHaveClass('dhk-numitem', 'first');
  });

  it('does not claim to be a list item outside a NumberedList', () => {
    render(<NumberedItem index="01" title="Alone" />);
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('can be controlled, and only references its panel while the panel exists', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<NumberedItem index="01" title="One" isOpen={false} onOpenChange={change}>Body</NumberedItem>);
    const button = screen.getByRole('button', { name: /One/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveAttribute('aria-controls');
    await user.click(button);
    expect(change).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Body')).toBeNull();
    rerender(<NumberedItem index="01" title="One" isOpen onOpenChange={change}>Body</NumberedItem>);
    expect(document.getElementById(button.getAttribute('aria-controls')!)).toHaveTextContent('Body');
  });

  it('shows the open/close sign from state, and a static item keeps the sign it was given', () => {
    const { container, rerender } = render(<NumberedItem index="01" title="One" sign="+" defaultOpen>Body</NumberedItem>);
    expect(container.querySelector('.dhk-numitem__sign')).toHaveTextContent('\u2212');
    rerender(<NumberedItem index="01" title="One" sign="+" static>Body</NumberedItem>);
    expect(container.querySelector('.dhk-numitem__sign')).toHaveTextContent('+');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('editorial headings and links', () => {
  it('DisplayHeading can be any heading level', () => {
    render(<DisplayHeading as="h3">A question.</DisplayHeading>);
    expect(screen.getByRole('heading', { level: 3, name: 'A question.' })).toBeInTheDocument();
  });

  it('SectionIntro lets the page choose the heading level', () => {
    render(<SectionIntro title="Make the process visible." headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Make the process visible.');
  });

  it('OfferCard passes link attributes to its call to action', () => {
    const onClick = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(<OfferCard index="01" title="Diagnostic" cta={{ label: 'Book a call', href: 'https://example.com/book', target: '_blank', rel: 'noreferrer', onClick }} />);
    const link = screen.getByRole('link', { name: /Book a call/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    link.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('CapabilityIndex is a list', () => {
    render(<CapabilityIndex heading="03 capabilities" items={['One', 'Two', 'Three']} />);
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3);
  });
});
