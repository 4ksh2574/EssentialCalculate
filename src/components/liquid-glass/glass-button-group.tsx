'use client'

import { Button, type ButtonActionDetails } from '@ui-sdk/react/button'
import {
  Children,
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'

import {
  followGlass,
  GLASS_REVEAL,
  GlassLayer,
  GlassReveal,
  useLiquidGlassDisabled,
  type GlassMaterial,
  type GlassOptics,
} from './glass-layer'

type GroupContextValue = {
  rootRef: Ref<HTMLDivElement | null>
  follow: () => void
  size: GlassButtonGroupSize
  glassDisabled: boolean
}

const OuterGroupContext = createContext<GroupContextValue | null>(null)
const BodyGroupContext = createContext<GroupContextValue | null>(null)

export type GlassButtonGroupSize = 'xs' | 'sm' | 'md'

export type GlassButtonGroupProps = {
  children?: ReactNode
  /**
   * `tinted`: liquid glass painted in the group's own CSS background (default white unless styled).
   * `clear`: transparent refracting glass that bends what sits behind it.
   */
  material?: GlassMaterial
  size?: GlassButtonGroupSize
  tint?: number
  blur?: number
  optics?: GlassOptics
  swell?: boolean
  pull?: boolean
  backdrop?: string
  except?: string
  glassDisabled?: boolean
  /** Mark explicitly as spacing-only outer container (auto-detected when nested groups exist). */
  outer?: boolean
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLDivElement>
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'className' | 'style'>

const bodySizes: Record<GlassButtonGroupSize, string> = {
  xs: 'h-8 p-0.5 gap-0.5',
  sm: 'h-9 p-1 gap-0.5',
  md: 'h-11 p-1 gap-1',
}

const fallbackBody: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/75 text-neutral-900 shadow-sm dark:border-white/15 dark:bg-white/12 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted:
    'bg-white/95 text-neutral-900 shadow-sm border border-black/8 dark:bg-neutral-900/90 dark:text-white dark:border-white/12',
}

function hasNestedGroupOrMenu(children: ReactNode): boolean {
  for (const child of Children.toArray(children)) {
    if (!child || typeof child !== 'object' || !('type' in child)) continue
    const t = child.type as { displayName?: string } | undefined
    if (t === GlassButtonGroup || t?.displayName === 'GlassMenu' || t?.displayName === 'GlassButtonGroup') {
      return true
    }
  }
  return false
}

export function GlassButtonGroup({
  children,
  material = 'tinted',
  size = 'md',
  tint,
  blur,
  optics,
  swell = true,
  pull = true,
  backdrop,
  except,
  glassDisabled = false,
  outer,
  className = '',
  style,
  role = 'group',
  ref,
  ...rest
}: GlassButtonGroupProps) {
  const parentOuter = useContext(OuterGroupContext)
  const globalGlassDisabled = useLiquidGlassDisabled()
  const effectiveGlassDisabled = glassDisabled || globalGlassDisabled
  const localRef = useRef<HTMLDivElement | null>(null)
  const isOuter = outer ?? (!parentOuter && hasNestedGroupOrMenu(children))

  const assignRef = (node: HTMLDivElement | null) => {
    localRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref && 'current' in ref) (ref as { current: HTMLDivElement | null }).current = node
  }

  const follow = () => {
    const target = parentOuter ? (parentOuter.rootRef as { current: HTMLDivElement | null }).current : localRef.current
    if (target) followGlass(target)
  }

  const ctxValue: GroupContextValue = {
    rootRef: localRef,
    follow,
    size,
    glassDisabled: effectiveGlassDisabled,
  }

  if (isOuter) {
    return (
      <OuterGroupContext.Provider value={ctxValue}>
        <div
          ref={assignRef}
          role={role}
          style={style}
          className={`inline-flex items-center gap-1.5 ${className}`}
          {...rest}
        >
          {children}
        </div>
      </OuterGroupContext.Provider>
    )
  }

  const effectiveTint = material === 'clear' ? (tint ?? 0.42) : tint
  const effectiveOptics: GlassOptics | undefined =
    material === 'clear'
      ? {
          mirror: 0.5,
          cursorLight: false,
          ...optics,
        }
      : {
          cursorLight: false,
          ...optics,
        }

  return (
    <BodyGroupContext.Provider value={ctxValue}>
      <div
        ref={assignRef}
        role={role}
        data-glass-host=""
        data-glass-tempo="quick"
        style={style}
        className={`relative inline-flex shrink-0 items-center rounded-full ${bodySizes[size]} ${fallbackBody[material]} ${className}`}
        {...rest}
      >
        <GlassLayer
          material={material}
          tint={effectiveTint}
          blur={blur}
          optics={effectiveOptics}
          swell={swell}
          pull={pull}
          backdrop={backdrop}
          except={except}
          disabled={effectiveGlassDisabled}
        />
        {children}
      </div>
    </BodyGroupContext.Provider>
  )
}
GlassButtonGroup.displayName = 'GlassButtonGroup'

export type GlassButtonGroupItemProps = {
  children?: ReactNode
  /** Word revealed beside the icon on hover/focus, or always when `--glass-open: 1`. */
  reveal?: ReactNode
  /** Marks the item visually selected inside the group. */
  active?: boolean
  activeClassName?: string
  activeStyle?: CSSProperties
  size?: GlassButtonGroupSize
  onClick?: (event: MouseEvent<HTMLElement>, details: ButtonActionDetails) => unknown
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLButtonElement>
} & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className' | 'style' | 'onClick'>

const itemSizes: Record<GlassButtonGroupSize, string> = {
  xs: 'h-7 min-w-7 px-2 text-xs [&_svg]:size-3.5',
  sm: 'h-7 min-w-7 px-2.5 text-[12.5px] [&_svg]:size-3.5',
  md: 'h-9 min-w-9 px-3 text-[13px] [&_svg]:size-4',
}

export function GlassButtonGroupItem({
  children,
  reveal,
  active = false,
  activeClassName = '',
  activeStyle,
  size: sizeProp,
  type = 'button',
  className = '',
  style,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  'aria-label': ariaLabel,
  ...rest
}: GlassButtonGroupItemProps) {
  const group = useContext(BodyGroupContext)
  const size = sizeProp ?? group?.size ?? 'md'
  const [shown, setShown] = useState(false)

  const handleOpen = (open: boolean) => {
    if (reveal == null) return
    setShown(open)
    if (!group?.glassDisabled) {
      group?.follow()
    }
  }

  const resolvedAriaLabel =
    ariaLabel ?? (typeof reveal === 'string' ? reveal : undefined)

  return (
    <Button
      type={type}
      aria-label={resolvedAriaLabel}
      aria-pressed={active || undefined}
      onPointerEnter={(e) => {
        handleOpen(true)
        onPointerEnter?.(e)
      }}
      onPointerLeave={(e) => {
        handleOpen(false)
        onPointerLeave?.(e)
      }}
      onFocus={(e) => {
        handleOpen(true)
        onFocus?.(e)
      }}
      onBlur={(e) => {
        handleOpen(false)
        onBlur?.(e)
      }}
      style={active && activeStyle ? { ...style, ...activeStyle } : style}
      className={`relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap outline-none select-none transition-[background-color,color,opacity,transform,padding] ${GLASS_REVEAL} active:scale-95 focus-visible:ring-2 focus-visible:ring-[#3291FF] disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0 ${
        active
          ? activeClassName || 'bg-black/10 text-current dark:bg-white/18'
          : 'hover:bg-black/6 dark:hover:bg-white/10'
      } ${itemSizes[size]} ${className}`}
      {...rest}
    >
      {reveal != null ? (
        <GlassReveal word={reveal} shown={shown} keep>
          {children}
        </GlassReveal>
      ) : (
        children
      )}
    </Button>
  )
}
GlassButtonGroupItem.displayName = 'GlassButtonGroupItem'
