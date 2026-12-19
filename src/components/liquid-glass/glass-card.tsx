'use client'

import type { ComponentPropsWithoutRef, CSSProperties, ReactNode, Ref } from 'react'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './glass-layer'

export type GlassCardProps = {
  children?: ReactNode
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  live?: boolean
  backdrop?: string
  slack?: number | { x?: number; y?: number; fixedWidth?: boolean }
  except?: string
  glassDisabled?: boolean
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLDivElement>
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'className' | 'style'>

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/82 text-neutral-900 shadow-lg dark:border-white/15 dark:bg-neutral-900/78 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: 'shadow-lg',
}

export function GlassCard({
  children,
  material = 'clear',
  tint = 0.2,
  blur,
  optics,
  live = false,
  backdrop,
  slack,
  except,
  glassDisabled = false,
  className = '',
  style,
  ref,
  ...rest
}: GlassCardProps) {
  return (
    <div
      ref={ref}
      data-glass-host=""
      style={style}
      className={`relative rounded-3xl shadow-[0_14px_34px_rgba(0,0,0,0.18)] transition-[color,opacity,transform] duration-200 ${fallback[material]} ${className}`}
      {...rest}
    >
      <GlassLayer
        material={material}
        tint={tint}
        blur={blur}
        optics={{ shadow: 0, mirror: 0, cursorLight: false, ...optics }}
        swell={false}
        pull={false}
        live={live}
        backdrop={backdrop}
        slack={slack}
        except={except}
        disabled={glassDisabled}
      />
      {children}
    </div>
  )
}

export default GlassCard
