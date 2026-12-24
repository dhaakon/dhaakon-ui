import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card, CardBody, CardFooter, CardHeader } from './Card';

describe('Card', () => {
  it('forwards a ref from every part, not only the root', () => {
    const refs = { card: createRef<HTMLDivElement>(), header: createRef<HTMLDivElement>(), body: createRef<HTMLDivElement>(), footer: createRef<HTMLDivElement>() };
    render(
      <Card ref={refs.card} data-testid="card">
        <CardHeader ref={refs.header} title="brain" subtitle="Orchestration API" data-testid="header" />
        <CardBody ref={refs.body} data-testid="body">Tasks</CardBody>
        <CardFooter ref={refs.footer} data-testid="footer">Open</CardFooter>
      </Card>,
    );
    for (const part of ['card', 'header', 'body', 'footer'] as const) {
      expect(refs[part].current, part).toBe(screen.getByTestId(part));
    }
  });
});
