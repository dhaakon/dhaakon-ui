import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dialog } from './Dialog';
import { Button } from '../Button/Button';
import { Field } from '../Field/Field';
import { Input } from '../Input/Input';
import { Select, SelectItem } from '../Select/Select';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof Dialog>;

export const Basic: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Delete team</Button>
        <Dialog
          isOpen={open}
          onOpenChange={setOpen}
          title="Delete skunkworks-dev-team?"
          description="This removes the Gitea org and all 6 repositories. It cannot be undone."
          footer={(close) => (
            <>
              <Button variant="ghost" onClick={close}>Cancel</Button>
              <Button variant="accent" onClick={close}>Delete</Button>
            </>
          )}
        />
      </>
    );
  },
};

export const WithForm: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="outline" onClick={() => setOpen(true)}>New agent</Button>
        <Dialog
          isOpen={open}
          onOpenChange={setOpen}
          title="Spawn agent"
          footer={(close) => (
            <>
              <Button variant="ghost" onClick={close}>Cancel</Button>
              <Button onClick={close}>Spawn</Button>
            </>
          )}
        >
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <Field label="Role"><Input defaultValue="designer" /></Field>
            {/* A kit overlay opened inside the dialog renders into it, above the top layer. */}
            <Select label="Team" defaultValue="research">
              <SelectItem id="research">Research</SelectItem>
              <SelectItem id="platform">Platform</SelectItem>
            </Select>
            <Field label="Model" description="Overrides the team default."><Input placeholder="claude-sonnet-5" /></Field>
          </div>
        </Dialog>
      </>
    );
  },
};
