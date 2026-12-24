import { SettingRow } from '@dhaakon/ui/app';
import { Select, SelectItem, Switch } from '@dhaakon/ui';

export default function Demo() {
  return (
    <>
      <SettingRow
        title="Auto-restart containers"
        description="Recreate a container when its health check fails three times running."
        // The function form hands the row's title and description to the control as its name.
        control={(labelling) => <Switch {...labelling} defaultSelected />}
      />
      <SettingRow
        title="Anonymous metrics"
        description="Sends aggregate counts only. Never repository contents or prompts."
        control={(labelling) => <Switch {...labelling} />}
      />
      <SettingRow
        title="Log retention"
        description="How long container logs are kept before rotation."
        control={(labelling) => (
          <div style={{ minWidth: 140 }}>
            <Select {...labelling} defaultValue="30">
              <SelectItem id="7">7 days</SelectItem>
              <SelectItem id="30">30 days</SelectItem>
              <SelectItem id="90">90 days</SelectItem>
            </Select>
          </div>
        )}
      />
    </>
  );
}
