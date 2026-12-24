import { useState } from 'react';
import { Button, Dialog, Field, Input, Select, SelectItem } from '@dhaakon/ui';

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>Spawn agent</Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        title="Spawn agent"
        description="The agent joins the team's Gitea org and Zulip stream."
        footer={(close) => (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button onClick={close}>Spawn</Button>
          </>
        )}
      >
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <Field label="Role"><Input defaultValue="designer" /></Field>
          <Select label="Team" defaultValue="research">
            <SelectItem id="research">Research</SelectItem>
            <SelectItem id="platform">Platform</SelectItem>
          </Select>
        </div>
      </Dialog>
    </>
  );
}
