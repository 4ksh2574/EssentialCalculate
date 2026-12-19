'use client'

import { Button, type ButtonActionDetails } from '@ui-sdk/react/button'
import type { ComponentPropsWithoutRef, CSSProperties, MouseEvent, ReactNode, Ref } from 'react'

import { GlassLayer, GlassSwap, useLiquidGlassDisabled, type GlassMaterial, type GlassOptics } from './glass-layer'

export type GlassButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export type GlassButtonProps = {
  children?: ReactNode
  icon?: ReactNode
  iconPosition?: 'start' | 'end'
  size?: GlassButtonSize
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  swell?: boolean
  pull?: boolean
  pulse?: number | boolean
  pulseHold?: number
  backdrop?: string
  live?: boolean
  slack?: number | { x?: number; y?: number; fixedWidth?: boolean }
  except?: string
  glassDisabled?: boolean
  focusableWhenDisabled?: boolean
  pendingAnnouncement?: string
  onClick?: (event: MouseEvent<HTMLElement>, details: ButtonActionDetails) => unknown
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLButtonElement>
} & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className' | 'style' | 'onClick'>

const sizes: Record<GlassButtonSize, { text: string; iconOnly: string }> = {
  xs: {
    text: 'h-7 px-2.5 text-xs gap-1 [&_svg]:size-3.5',
    iconOnly: 'size-7 px-0 [&_svg]:size-3.5',
  },
  sm: {
    text: 'h-8 px-3 text-[13px] gap-1.5 [&_svg]:size-3.5',
    iconOnly: 'size-8 px-0 [&_svg]:size-3.5',
  },
  md: {
    text: 'h-10 px-4 text-sm gap-2 [&_svg]:size-4',
    iconOnly: 'size-10 px-0 [&_svg]:size-4',
  },
  lg: {
    text: 'h-12 px-5 text-[15px] gap-2 [&_svg]:size-[18px]',
    iconOnly: 'size-12 px-0 [&_svg]:size-[18px]',
  },
  xl: {
    text: 'h-14 px-6 text-base gap-2.5 [&_svg]:size-5',
    iconOnly: 'size-14 px-0 [&_svg]:size-5',
  },
}

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/70 text-neutral-900 shadow-sm dark:border-white/15 dark:bg-white/12 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

export function GlassButton({
  children,
  icon,
  iconPosition = 'start',
  size = 'md',
  material = 'clear',
  tint,
  blur,
  optics,
  swell = true,
  pull = true,
  pulse,
  pulseHold,
  backdrop,
  live = false,
  slack,
  except,
  glassDisabled = false,
  type = 'button',
  className = '',
  style,
  ...rest
}: GlassButtonProps) {
  const globalDisabled = useLiquidGlassDisabled()
  const isGlassOff = glassDisabled || globalDisabled
  const hasChildren =
    children !== undefined &&
    children !== null &&
    children !== false &&
    children !== ''
  const sizeClass = hasChildren ? sizes[size].text : sizes[size].iconOnly

  const iconEl = icon != null ? <GlassSwap>{icon}</GlassSwap> : null
  const labelEl = hasChildren ? <GlassSwap>{children}</GlassSwap> : null

  return (
    <Button
      type={type}
      data-glass-host=""
      data-glass-tempo="quick"
      style={style}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap outline-none select-none transition-[color,opacity,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-default [&_svg]:shrink-0 ${isGlassOff ? 'active:scale-[0.97]' : ''} ${sizeClass} ${fallback[material]} ${className}`}
      {...rest}
    >
      <GlassLayer
        material={material}
        tint={tint}
        blur={blur}
        optics={optics}
        swell={swell}
        pull={pull}
        pulse={pulse}
        pulseHold={pulseHold}
        backdrop={backdrop}
        live={live}
        slack={slack}
        except={except}
        disabled={glassDisabled}
      />
      {iconPosition === 'start' ? (
        <>
          {iconEl}
          {labelEl}
        </>
      ) : (
        <>
          {labelEl}
          {iconEl}
        </>
      )}
    </Button>
  )
}

export default GlassButton
