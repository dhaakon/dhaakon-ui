'use client';

import { type ReactElement, type ReactNode } from 'react';
import {
  Collection,
  MenuTrigger,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuSection,
  SubmenuTrigger,
  Popover,
  Separator,
  Header,
  type MenuProps as AriaMenuProps,
  type MenuItemProps as AriaMenuItemProps,
  type MenuSectionProps as AriaMenuSectionProps,
  type PopoverProps as AriaPopoverProps,
} from 'react-aria-components';
import { cn } from '../../lib/cn';
import { CheckIcon, ChevronRightIcon } from '../../lib/icons';

export interface MenuProps<T extends object> extends Omit<AriaMenuProps<T>, 'className'> {
  /** The control that opens the menu — a kit or React Aria `Button`. */
  trigger: ReactNode;
  placement?: AriaPopoverProps['placement'];
  /** Controlled open state, as on `Popover`, `Modal` and `Drawer`. */
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** `longPress` keeps a plain press free for the trigger's own action. Default `press`. */
  openOn?: 'press' | 'longPress';
  className?: string;
}

/**
 * A dropdown action menu. Typeahead, arrow keys, Esc-to-close and focus
 * restoration come from React Aria.
 *
 * With `selectionMode`, items become checkable and draw their own check.
 *
 * ```tsx
 * <Menu trigger={<Button>Actions</Button>}>
 *   <MenuItem onAction={…}>Rename</MenuItem>
 * </Menu>
 * ```
 */
export function Menu<T extends object>({
  trigger,
  placement = 'bottom start',
  isOpen,
  defaultOpen,
  onOpenChange,
  openOn,
  className,
  ...rest
}: MenuProps<T>) {
  return (
    <MenuTrigger isOpen={isOpen} defaultOpen={defaultOpen} onOpenChange={onOpenChange} trigger={openOn}>
      {trigger}
      <Popover className="dhk-popover" placement={placement}>
        <AriaMenu {...rest} className={cn('dhk-menu', className)} />
      </Popover>
    </MenuTrigger>
  );
}

export interface MenuItemProps extends Omit<AriaMenuItemProps, 'className' | 'children'> {
  children?: ReactNode;
  /** Leading icon; give it a `1em` box. */
  icon?: ReactNode;
  /** Destructive styling for delete/revoke actions. */
  danger?: boolean;
  className?: string;
}

/**
 * One row. In a menu with `selectionMode` it shows a check when selected; as
 * a `SubMenu` trigger it shows a chevron. Plain-text children double as the
 * `textValue` used for typeahead; give any other row a `textValue`.
 */
export function MenuItem({ children, icon, danger, className, textValue, ...rest }: MenuItemProps) {
  return (
    <AriaMenuItem
      {...rest}
      textValue={textValue ?? (typeof children === 'string' ? children : undefined)}
      className={cn('dhk-menu__item', danger && 'dhk-menu__item--danger', className)}
    >
      {({ selectionMode, isSelected, hasSubmenu }) => (
        <>
          {/* The column is reserved for every item of a selectable menu, so labels line up. */}
          {selectionMode !== 'none' && (
            <span className="dhk-menu__item-check" aria-hidden>
              {isSelected && <CheckIcon />}
            </span>
          )}
          {icon != null && (
            <span className="dhk-menu__item-icon" aria-hidden>
              {icon}
            </span>
          )}
          <span className="dhk-menu__item-label">{children}</span>
          {hasSubmenu && <ChevronRightIcon className="dhk-menu__item-chevron" />}
        </>
      )}
    </AriaMenuItem>
  );
}

export function MenuSeparator({ className }: { className?: string }) {
  return <Separator className={cn('dhk-menu__separator', className)} />;
}

export interface MenuGroupProps<T extends object>
  extends Omit<AriaMenuSectionProps<T>, 'children' | 'className'> {
  /** Visible heading; it names the group. Without one, pass `aria-label`. */
  label?: ReactNode;
  /** `<MenuItem>` elements, or a render function when using `items`. */
  children: ReactNode | ((item: T) => ReactNode);
  className?: string;
}

/** A labelled block of items inside a menu. */
export function MenuGroup<T extends object>({ label, children, items, className, ...rest }: MenuGroupProps<T>) {
  return (
    <MenuSection {...rest} className={className}>
      {label != null && <Header className="dhk-menu__section-label">{label}</Header>}
      {typeof children === 'function' ? <Collection items={items}>{children}</Collection> : children}
    </MenuSection>
  );
}

export interface SubMenuProps<T extends object> extends Omit<AriaMenuProps<T>, 'className'> {
  /** The parent row that opens the submenu — a `<MenuItem>`. */
  trigger: ReactElement;
  className?: string;
}

/**
 * A nested menu. React Aria opens it on hover with a safe-triangle delay, on
 * ArrowRight, and closes it on ArrowLeft or Escape.
 *
 * ```tsx
 * <SubMenu trigger={<MenuItem>Move to…</MenuItem>}>
 *   <MenuItem>Archive</MenuItem>
 * </SubMenu>
 * ```
 */
export function SubMenu<T extends object>({ trigger, className, ...rest }: SubMenuProps<T>) {
  return (
    <SubmenuTrigger>
      {trigger}
      <Popover className="dhk-popover">
        <AriaMenu {...rest} className={cn('dhk-menu', className)} />
      </Popover>
    </SubmenuTrigger>
  );
}
