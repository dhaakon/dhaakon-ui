import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { Avatar, AvatarGroup } from './Avatar';

const axeRules = { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } };

describe('Avatar', () => {
  it('shows a new image after an earlier src failed to load', () => {
    const { rerender, container } = render(<Avatar name="Ada Lovelace" src="/broken.png" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    rerender(<Avatar name="Ada Lovelace" src="/works.png" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/works.png');
  });

  it('never exposes an unnamed image role', async () => {
    const { container } = render(<><Avatar initials="DP" /><Avatar fallback={<svg aria-hidden />} /><Avatar name="Ada Lovelace" /></>);
    // Initials with no name are the only text there is, so they stay readable.
    expect(screen.getByText('DP')).not.toHaveAttribute('aria-hidden');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument();
    const result = await axe.run(container, axeRules);
    expect(result.violations.map((violation) => violation.id)).toEqual([]);
  });

  it('puts the status into the accessible name, with and without an image', () => {
    render(<><Avatar name="Ada Lovelace" status="online" /><Avatar name="Grace Hopper" src="/grace.png" status="busy" /><Avatar name="Alan Turing" status="away" statusLabel="Absent" /></>);
    expect(screen.getByRole('img', { name: 'Ada Lovelace, online' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Grace Hopper, busy' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Alan Turing, Absent' })).toBeInTheDocument();
  });

  it('derives initials by code point, not UTF-16 unit', () => {
    render(<Avatar name="𝒜da 𝓛ovelace" />);
    expect(screen.getByRole('img', { name: '𝒜da 𝓛ovelace' })).toHaveTextContent('𝒜𝓛');
  });
});

describe('AvatarGroup', () => {
  it('counts only rendered avatars, through fragments and conditionals', () => {
    const show = false;
    render(
      <AvatarGroup max={2}>
        {show && <Avatar name="Hidden Person" />}
        <>
          <Avatar name="Ada Lovelace" />
          <Avatar name="Grace Hopper" />
        </>
        <Avatar name="Alan Turing" />
      </AvatarGroup>,
    );
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Grace Hopper' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Alan Turing' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '1 more' })).toHaveTextContent('+1');
  });

  it('applies its size to every avatar that does not set its own', () => {
    render(<AvatarGroup size="lg" max={1}><Avatar name="Ada Lovelace" /><Avatar name="Grace Hopper" /></AvatarGroup>);
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveClass('dhk-avatar--lg');
    expect(screen.getByRole('img', { name: '1 more' })).toHaveClass('dhk-avatar--lg');
  });
});

describe('Avatar refs', () => {
  it('forwards refs and DOM attributes from the avatar and the group', () => {
    const avatar = createRef<HTMLSpanElement>();
    const group = createRef<HTMLDivElement>();
    render(<AvatarGroup ref={group} data-testid="group"><Avatar ref={avatar} name="Ada Lovelace" data-testid="ada" /></AvatarGroup>);
    expect(group.current).toBe(screen.getByTestId('group'));
    expect(avatar.current).toBe(screen.getByTestId('ada'));
  });
});
