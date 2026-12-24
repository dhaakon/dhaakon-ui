'use client';

import { type ReactNode } from 'react';
import {
  Tabs as AriaTabs,
  TabList as AriaTabList,
  Tab as AriaTab,
  TabPanel as AriaTabPanel,
  type TabsProps as AriaTabsProps,
  type TabListProps as AriaTabListProps,
  type TabProps as AriaTabProps,
  type TabPanelProps as AriaTabPanelProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';

export interface TabsProps
  extends Omit<AriaTabsProps, 'selectedKey' | 'defaultSelectedKey' | 'onSelectionChange' | 'onChange' | 'className' | 'children'> {
  value?: string;
  defaultValue?: string;
  /** Called with the `value` of the tab that was selected. */
  onChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
  /** Automatic activation by default; manual activation uses Enter or Space. */
  keyboardActivation?: 'automatic' | 'manual';
  className?: string;
  children: ReactNode;
}

/**
 * React Aria owns focus, enabled-key navigation, RTL and selection. Selection
 * is `value` / `defaultValue` / `onChange`; every other React Aria `Tabs`
 * prop and DOM attribute (`id`, `aria-*`, `data-*`, `isDisabled`,
 * `disabledKeys`) passes through.
 */
export function Tabs({ value, defaultValue, onChange, className, children, ...rest }: TabsProps) {
  return (
    <AriaTabs
      {...rest}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => onChange?.(String(key))}
      className={cn('dhk-tabs', className)}
    >
      {children}
    </AriaTabs>
  );
}

export interface TabListProps extends Omit<AriaTabListProps<object>, 'className' | 'children' | 'items' | 'dependencies'> {
  className?: string;
  children: ReactNode;
}

/** Name it with `aria-label`, or `aria-labelledby` pointing at a visible heading. */
export function TabList({ className, children, ...rest }: TabListProps) {
  return (
    <AriaTabList {...rest} className={cn('dhk-tabs__list', className)}>
      {children}
    </AriaTabList>
  );
}

export interface TabProps extends Omit<AriaTabProps, 'id' | 'isDisabled' | 'className' | 'children'> {
  value: string;
  isDisabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function Tab({ value, isDisabled, className, children, ...rest }: TabProps) {
  return (
    <AriaTab {...rest} id={value} isDisabled={isDisabled} className={cn('dhk-tabs__tab', className)}>
      {children}
    </AriaTab>
  );
}

export interface TabPanelProps extends Omit<AriaTabPanelProps, 'id' | 'className' | 'children'> {
  value: string;
  className?: string;
  children: ReactNode;
}

/**
 * Only the selected panel is in the DOM. Pass `shouldForceMount` to keep a
 * panel mounted (and its form state alive) while another tab is selected.
 */
export function TabPanel({ value, className, children, ...rest }: TabPanelProps) {
  return (
    <AriaTabPanel {...rest} id={value} className={cn('dhk-tabs__panel', className)}>
      {children}
    </AriaTabPanel>
  );
}
