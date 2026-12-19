'use client'

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  type MenuContentProps,
  type MenuItemProps,
  type MenuProps,
} from '@ui-sdk/react/menu'
import { isValidElement, type ComponentPropsWithoutRef, type CSSProperties, type ReactElement, type ReactNode } from 'react'

import { GlassLayer, type GlassOptics } from './glass-layer'

export type GlassMenuProps = MenuProps

export function GlassMenu({ children, ...props }: GlassMenuProps) {
  return <Menu {...props}>{children}</Menu>
}
GlassMenu.displayName = 'GlassMenu'

export type GlassMenuTriggerProps = Omit<ComponentPropsWithoutRef<typeof MenuTrigger>, 'render'> & {
  asChild?: boolean
  render?: ComponentPropsWithoutRef<typeof MenuTrigger>['render']
  children?: ReactNode
}

export function GlassMenuTrigger({
  asChild = false,
  render,
  children,
  ...props
}: GlassMenuTriggerProps) {
  if (asChild && isValidElement(children)) {
    return (
      <MenuTrigger
        {...props}
        render={children as ReactElement<Record<string, unknown>>}
      />
    )
  }
  return (
    <MenuTrigger {...props} render={render}>
      {children}
    </MenuTrigger>
  )
}
GlassMenuTrigger.displayName = 'GlassMenuTrigger'

export type GlassMenuContentProps = Omit<
  ComponentPropsWithoutRef<typeof MenuContent>,
  'className' | 'style'
> & {
  align?: MenuContentProps['align']
  side?: MenuContentProps['side']
  sideOffset?: MenuContentProps['sideOffset']
  tint?: number
  blur?: number
  optics?: GlassOptics
  glassDisabled?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

const MENU_ANIM_CSS = `
@keyframes glass-menu-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
[data-glass-menu-content] {
  animation: glass-menu-in 160ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  [data-glass-menu-content] {
    animation: none;
  }
}
`

export function GlassMenuContent({
  align = 'end',
  side = 'bottom',
  sideOffset = 8,
  tint = 0.72,
  blur = 14,
  optics,
  glassDisabled = false,
  className = '',
  style,
  children,
  ...props
}: GlassMenuContentProps) {
  return (
    <MenuContent
      align={align}
      side={side}
      sideOffset={sideOffset}
      data-glass-host=""
      data-glass-menu-content=""
      style={style}
      className={`relative z-50 min-w-[184px] overflow-hidden rounded-2xl border border-black/10 bg-white/92 p-1.5 text-neutral-900 shadow-[0_14px_38px_rgba(0,0,0,0.18)] outline-none dark:border-white/15 dark:bg-neutral-900/92 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 ${className}`}
      {...props}
    >
      <style href="liquid-glass-menu" precedence="default">
        {MENU_ANIM_CSS}
      </style>
      <GlassLayer
        material="clear"
        tint={tint}
        blur={blur}
        swell={false}
        pull={false}
        optics={{
          shadow: 0,
          mirror: 0,
          cursorLight: false,
          borderAlpha: 0.14,
          ...optics,
        }}
        disabled={glassDisabled}
      />
      <div className="relative z-10 flex flex-col gap-0.5">{children}</div>
    </MenuContent>
  )
}
GlassMenuContent.displayName = 'GlassMenuContent'

export type GlassMenuItemProps = Omit<
  ComponentPropsWithoutRef<typeof MenuItem>,
  'className' | 'style'
> &
  Pick<MenuItemProps, 'destructive' | 'onSelect' | 'disabled' | 'closeOnSelect'> & {
    className?: string
    style?: CSSProperties
    children?: ReactNode
  }

export function GlassMenuItem({
  destructive = false,
  className = '',
  style,
  children,
  ...props
}: GlassMenuItemProps) {
  return (
    <MenuItem
      destructive={destructive}
      data-glass-item=""
      style={style}
      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium outline-none select-none transition-colors duration-100 data-[highlighted]:bg-black/7 dark:data-[highlighted]:bg-white/12 data-[disabled]:pointer-events-none data-[disabled]:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 ${
        destructive
          ? 'text-[#ff3b30] dark:text-[#ff453a] data-[highlighted]:bg-[#ff3b30]/12'
          : 'text-current'
      } ${className}`}
      {...props}
    >
      {children}
    </MenuItem>
  )
}
GlassMenuItem.displayName = 'GlassMenuItem'

export function GlassMenuSeparator({
  className = '',
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return (
    <MenuSeparator
      style={style}
      className={`my-1 h-px bg-black/10 dark:bg-white/12 ${className}`}
    />
  )
}
GlassMenuSeparator.displayName = 'GlassMenuSeparator'
