import { useState } from 'react';
import { Button, Dialog, Popover, Select, SelectItem, useToast, type Key } from '@dhaakon/ui';
import { ConfirmDialog } from '@dhaakon/ui/app';
import { Exhibit, Readout } from './Exhibit';

export function DialogOverlays() {
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState<Key | null>('fra');
  return (
    <Exhibit
      id="rel-dialog-overlays"
      title="Menus and pickers inside a dialog"
      was="A Select, Menu, Tooltip or DatePicker opened inside a native Dialog rendered behind it and could not be clicked: the hit test at the option returned the dialog's own input."
      now="The dialog hosts its own overlay layer. Escape or an outside press closes only the list."
    >
      <div className="rel-row">
        <Button onPress={() => setOpen(true)}>Open the dialog</Button>
        <Readout label="Region chosen">{String(region)}</Readout>
      </div>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        title="Deploy target"
        description="Choose a region, then close the dialog."
        footer={(close) => <Button onPress={close}>Done</Button>}
      >
        <Select label="Region" value={region} onChange={setRegion}>
          <SelectItem id="fra">Frankfurt</SelectItem>
          <SelectItem id="iad">Virginia</SelectItem>
          <SelectItem id="sin">Singapore</SelectItem>
        </Select>
      </Dialog>
    </Exhibit>
  );
}

export function ToastTiming() {
  const { toast } = useToast();
  const [raised, setRaised] = useState(0);
  return (
    <Exhibit
      id="rel-toasts"
      title="Toasts keep their clock"
      was="After one toast was closed with its × button, no later toast ever timed out: an 800 ms toast was still on screen after 2.5 s. Over a modal, the toast region was inert and a click on a toast closed the modal."
      now="Pauses belong to each toast and end with it. The region stays usable above modals, shows at most five at once, and returns focus where it came from."
    >
      <div className="rel-row">
        <Button
          onPress={() => {
            toast({ title: `Notice ${raised + 1}`, description: 'Close me with ×, then raise another.', duration: 6000 });
            setRaised((n) => n + 1);
          }}
        >
          Raise a 6 s toast
        </Button>
        <Button
          variant="outline"
          onPress={() => {
            toast({ title: `Notice ${raised + 1}`, description: 'This one leaves after two seconds.', tone: 'success', duration: 2000 });
            setRaised((n) => n + 1);
          }}
        >
          Raise a 2 s toast
        </Button>
        <Readout label="Raised">{raised}</Readout>
      </div>
    </Exhibit>
  );
}

export function ControlledOverlays() {
  const [open, setOpen] = useState(false);
  const [calls, setCalls] = useState(0);
  return (
    <Exhibit
      id="rel-controlled"
      title="Popover and Tooltip can be controlled"
      was={<>The trigger never called <code>onOpenChange</code>, <code>isOpen</code> controlled nothing, and <code>defaultOpen</code> left the trigger reporting collapsed.</>}
      now="Open state belongs to the trigger, so the props do what they say."
    >
      <div className="rel-row">
        <Popover
          trigger={<Button variant="outline">Run details</Button>}
          isOpen={open}
          onOpenChange={(next) => {
            setOpen(next);
            setCalls((n) => n + 1);
          }}
          aria-label="Run details"
        >
          <p className="rel-popover">Started 09:14, finished 09:16. Exit code 0.</p>
        </Popover>
        <Button variant="ghost" onPress={() => setOpen(true)}>Open it from here</Button>
        <Readout label="isOpen">{String(open)}</Readout>
        <Readout label="onOpenChange calls">{calls}</Readout>
      </div>
    </Exhibit>
  );
}

export function AlertDialogs() {
  const [deleted, setDeleted] = useState(0);
  return (
    <Exhibit
      id="rel-alertdialog"
      title="Destructive confirmation is an alert dialog"
      was={<>ConfirmDialog was announced as an ordinary dialog, kept a half-typed phrase when reopened, and gave no sign of a pending action. Modal could not take <code>role="alertdialog"</code>.</>}
      now="It is an alert dialog that a stray outside press cannot dismiss. The phrase resets each time and the confirm button reports pending work."
    >
      <div className="rel-row">
        <ConfirmDialog
          trigger={<Button variant="outline">Delete environment</Button>}
          title="Delete staging?"
          description="This removes the environment and its 14 deployments."
          confirmLabel="Delete"
          confirmText="staging"
          destructive
          onConfirm={() => setDeleted((n) => n + 1)}
        />
        <Readout label="Confirmed">{deleted}</Readout>
      </div>
    </Exhibit>
  );
}
