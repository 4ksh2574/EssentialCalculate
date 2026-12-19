'use client'

import { FieldError, type FieldErrorProps, type FieldErrorState } from '@ui-sdk/react/field'
import { Input, InputClear, InputGroup, type InputOptions } from '@ui-sdk/react/input'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './glass-layer'

export type GlassInputSize = 'sm' | 'md' | 'lg'

export type GlassInputProps = {
  size?: GlassInputSize
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  glassDisabled?: boolean
  clearable?: boolean
  start?: ReactNode
  end?: ReactNode
  overlay?: ReactNode
  className?: string
  style?: CSSProperties
  inputClassName?: string
  inputStyle?: CSSProperties
  ref?: Ref<HTMLInputElement>
} & InputOptions &
  Omit<ComponentPropsWithoutRef<'input'>, 'size' | 'value' | 'defaultValue' | 'style' | 'className'>

const sizes: Record<GlassInputSize, string> = {
  sm: 'h-8 px-2.5 text-[13px] gap-1.5',
  md: 'h-10 px-3.5 text-sm gap-2',
  lg: 'h-12 px-4 text-[15px] gap-2.5',
}

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/75 text-neutral-900 shadow-sm dark:border-white/15 dark:bg-white/12 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

const INPUT_CSS = `
@keyframes glass-field-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(5px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(2px); }
}
[data-slot="field"][data-glass-shake] [data-slot="input-group"] {
  animation: glass-field-shake 0.36s cubic-bezier(.36,.07,.19,.97) both;
}
@keyframes glass-error-in {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.96);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}
@keyframes glass-error-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
  to {
    opacity: 0;
    transform: translateY(-6px) scale(0.96);
    filter: blur(3px);
  }
}
[data-glass-error-pill="in"] {
  animation: glass-error-in 0.24s cubic-bezier(.2,.8,.2,1) both;
}
[data-glass-error-pill="out"] {
  animation: glass-error-out 0.18s cubic-bezier(.4,0,1,1) both;
}
@media (prefers-reduced-motion: reduce) {
  [data-slot="field"][data-glass-shake] [data-slot="input-group"] {
    animation: none;
  }
  [data-glass-error-pill] {
    animation: none;
  }
}
`

const ClearIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5"
    aria-hidden
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
)

export function GlassInput({
  size = 'md',
  material = 'clear',
  tint = 0.45,
  blur,
  optics,
  glassDisabled = false,
  clearable = true,
  start,
  end,
  overlay,
  className = '',
  style,
  inputClassName = '',
  inputStyle,
  ...inputProps
}: GlassInputProps) {
  return (
    <InputGroup
      data-glass-host=""
      data-glass-tempo="quick"
      style={style}
      className={`group relative flex w-full items-center rounded-full outline-none transition-[box-shadow,opacity] duration-200 focus-within:ring-2 focus-within:ring-[#3291FF] has-[[data-invalid]]:ring-2 has-[[data-invalid]]:ring-[#ff3b30]/80 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 ${sizes[size]} ${fallback[material]} ${className}`}
    >
      <style href="liquid-glass-input" precedence="default">
        {INPUT_CSS}
      </style>
      <GlassLayer
        material={material}
        tint={tint}
        blur={blur}
        optics={{ mirror: 0, cursorLight: false, ...optics }}
        swell={false}
        pull={false}
        disabled={glassDisabled}
      />
      {start != null && (
        <span className="inline-flex shrink-0 items-center text-current opacity-65 [&_svg]:size-4">
          {start}
        </span>
      )}
      {overlay != null ? (
        <div className="relative flex min-w-0 flex-1 items-center">
          {overlay}
          <Input
            {...inputProps}
            style={inputStyle}
            className={`relative z-10 w-full min-w-0 bg-transparent text-current outline-none placeholder:text-current/45 disabled:cursor-not-allowed ${inputClassName}`}
          />
        </div>
      ) : (
        <Input
          {...inputProps}
          style={inputStyle}
          className={`w-full min-w-0 flex-1 bg-transparent text-current outline-none placeholder:text-current/45 disabled:cursor-not-allowed ${inputClassName}`}
        />
      )}
      {clearable && (
        <InputClear
          aria-label="Clear input"
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-current opacity-55 transition-all hover:bg-black/10 hover:opacity-95 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] dark:hover:bg-white/15"
        >
          <ClearIcon />
        </InputClear>
      )}
      {end != null && (
        <span className="inline-flex shrink-0 items-center gap-1">{end}</span>
      )}
    </InputGroup>
  )
}

export type GlassInputErrorProps = {
  match?: FieldErrorProps['match']
  onShownChange?: (shown: boolean) => void
  className?: string
  children?: ReactNode | ((state: FieldErrorState) => ReactNode)
}

function ErrorPresenceProbe({
  content,
  onMountChange,
  onTextChange,
}: {
  content: ReactNode
  onMountChange: (present: boolean) => void
  onTextChange: (text: ReactNode) => void
}) {
  useLayoutEffect(() => {
    onMountChange(true)
    return () => {
      onMountChange(false)
    }
  }, [onMountChange])

  useLayoutEffect(() => {
    onTextChange(content)
  }, [content, onTextChange])

  return null
}

export function GlassInputError({
  match,
  onShownChange,
  className = '',
  children,
}: GlassInputErrorProps) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(false)
  const [cachedText, setCachedText] = useState<ReactNode>(null)
  const [exiting, setExiting] = useState(false)
  const onShownRef = useRef(onShownChange)
  onShownRef.current = onShownChange

  const handleMountChange = useRef((present: boolean) => {
    setShown(present)
    if (present) {
      setExiting(false)
    } else {
      setExiting(true)
    }
  }).current

  const handleTextChange = useRef((text: ReactNode) => {
    setCachedText(text)
  }).current

  useEffect(() => {
    onShownRef.current?.(shown)
    if (shown) {
      const fieldEl = anchorRef.current?.closest('[data-slot="field"]') as HTMLElement | null
      if (fieldEl) {
        delete fieldEl.dataset.glassShake
        void fieldEl.offsetWidth
        fieldEl.dataset.glassShake = ''
        const t = window.setTimeout(() => {
          delete fieldEl.dataset.glassShake
        }, 400)
        return () => window.clearTimeout(t)
      }
    } else if (exiting) {
      const t = window.setTimeout(() => {
        setExiting(false)
        setCachedText(null)
      }, 190)
      return () => window.clearTimeout(t)
    }
  }, [shown, exiting])

  const renderContent = (state: FieldErrorState) => {
    const resolved =
      typeof children === 'function' ? children(state) : (children ?? state.message)
    return (
      <ErrorPresenceProbe
        content={resolved}
        onMountChange={handleMountChange}
        onTextChange={handleTextChange}
      />
    )
  }

  return (
    <span ref={anchorRef} className="contents">
      <style href="liquid-glass-input" precedence="default">
        {INPUT_CSS}
      </style>
      <FieldError match={match} className="sr-only">
        {renderContent}
      </FieldError>
      {(shown || exiting) && cachedText != null && (
        <div
          role="alert"
          data-glass-error-pill={shown ? 'in' : 'out'}
          className={`mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#ff3b30]/14 px-3 py-1 text-xs font-medium text-[#ff3b30] ring-1 ring-[#ff3b30]/25 dark:bg-[#ff453a]/18 dark:text-[#ff6961] dark:ring-[#ff453a]/30 ${className}`}
        >
          <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
          <span className="truncate">{cachedText}</span>
        </div>
      )}
    </span>
  )
}

export default GlassInput
