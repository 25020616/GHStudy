import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
  type Variants,
} from 'motion/react'
import {
  BookOpen,
  Code2,
  Compass,
  Cpu,
  Database,
  FlaskConical,
  Network,
  Sigma,
  Sparkles,
  Terminal,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { SubjectColor, SubjectIconKey } from '../types'
import { playTapticTick } from '../utils/taptic'

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: 'spring', stiffness: 460, damping: 32, mass: 0.85 } as const
const still: Variants = { hidden: { opacity: 1 }, visible: { opacity: 1 } }
export const cascade: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }
export const rise: Variants = {
  hidden: { opacity: 0, y: 15, filter: 'blur(10px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.42, ease } },
}

export const SUBJECT_ICONS: Record<SubjectIconKey, LucideIcon> = {
  cpu: Cpu,
  sigma: Sigma,
  code: Code2,
  network: Network,
  database: Database,
  book: BookOpen,
  flask: FlaskConical,
  compass: Compass,
  terminal: Terminal,
  sparkles: Sparkles,
}

export const SUBJECT_TONES: Record<SubjectColor, { solid: string; soft: string; glow: string; label: string }> = {
  blue: { solid: '#7ab0ff', soft: 'rgba(122, 176, 255, 0.16)', glow: 'rgba(122, 176, 255, 0.45)', label: 'Xanh dương' },
  indigo: { solid: '#9aa7ff', soft: 'rgba(154, 167, 255, 0.16)', glow: 'rgba(154, 167, 255, 0.45)', label: 'Chàm' },
  cyan: { solid: '#67e8f9', soft: 'rgba(103, 232, 249, 0.16)', glow: 'rgba(103, 232, 249, 0.4)', label: 'Cyan' },
  emerald: { solid: '#4ade80', soft: 'rgba(74, 222, 128, 0.16)', glow: 'rgba(74, 222, 128, 0.4)', label: 'Ngọc lục bảo' },
  amber: { solid: '#fbbf24', soft: 'rgba(251, 191, 36, 0.16)', glow: 'rgba(251, 191, 36, 0.4)', label: 'Vàng hổ phách' },
  violet: { solid: '#c4b5fd', soft: 'rgba(196, 181, 253, 0.16)', glow: 'rgba(196, 181, 253, 0.4)', label: 'Tím' },
  rose: { solid: '#fb7185', soft: 'rgba(251, 113, 133, 0.16)', glow: 'rgba(251, 113, 133, 0.4)', label: 'Hồng san hô' },
}

export function SubjectIcon({ icon, size = 18 }: { icon: SubjectIconKey; size?: number }) {
  const Icon = SUBJECT_ICONS[icon] ?? BookOpen
  return <Icon size={size} />
}

type Variant = 'primary' | 'secondary' | 'quiet' | 'icon' | 'danger'

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  onClick,
  ...props
}: HTMLMotionProps<'button'> & { variant?: Variant; size?: 'md' | 'sm' }) {
  const reduced = useReducedMotion()
  return (
    <motion.button
      type="button"
      whileHover={reduced || props.disabled ? undefined : { y: -1 }}
      whileTap={reduced || props.disabled ? undefined : { scale: 0.94 }}
      transition={spring}
      onClick={e => {
        if (!props.disabled) playTapticTick(0.42)
        onClick?.(e)
      }}
      {...props}
      className={`button button-${variant} ${size === 'sm' ? 'button-sm' : ''} ${className}`}
    />
  )
}

export function LinkButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...props
}: HTMLMotionProps<'a'> & { variant?: Variant; size?: 'md' | 'sm' }) {
  const reduced = useReducedMotion()
  return (
    <motion.a
      whileHover={reduced ? undefined : { y: -1 }}
      whileTap={reduced ? undefined : { scale: 0.95 }}
      transition={spring}
      {...props}
      className={`button button-${variant} ${size === 'sm' ? 'button-sm' : ''} ${className}`}
    />
  )
}

/**
 * Tactile iOS/giahuydevtrai-style Segmented Pill Switcher
 * Features spring-sliding active pill, spring-gliding hover ghost pill,
 * tap squish, and subtle Taptic click feedback.
 */
export function SegmentedPills<T extends string | number>({
  value,
  options,
  onChange,
  fullWidth = false,
  size = 'md',
  className = '',
}: {
  value: T
  options: { value: T; label: ReactNode; badge?: number }[]
  onChange: (val: T) => void
  fullWidth?: boolean
  size?: 'sm' | 'md'
  className?: string
}) {
  const [hovered, setHovered] = useState<T | null>(null)
  const reduced = useReducedMotion()
  const groupId = useId()

  return (
    <LayoutGroup id={groupId}>
      <div
        className={`sv-pills ${fullWidth ? 'w-full grid' : ''} ${className}`}
        style={fullWidth ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
        onPointerLeave={() => setHovered(null)}
        role="tablist"
      >
        {options.map(opt => {
          const isActive = opt.value === value
          const isHovered = opt.value === hovered && !isActive
          return (
            <motion.button
              key={String(opt.value)}
              type="button"
              role="tab"
              aria-selected={isActive}
              whileTap={reduced ? undefined : { scale: 0.94 }}
              transition={spring}
              className={`sv-pill-btn ${size === 'sm' ? 'sv-pill-btn-sm' : ''} ${isActive ? 'is-active' : ''} ${fullWidth ? 'justify-center' : ''}`}
              onPointerEnter={e => {
                if (e.pointerType !== 'touch') setHovered(opt.value)
              }}
              onFocus={() => setHovered(opt.value)}
              onBlur={() => setHovered(null)}
              onClick={() => {
                if (opt.value !== value) {
                  playTapticTick(0.68)
                  onChange(opt.value)
                }
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="seg-active"
                  className="sv-pill-bg"
                  transition={reduced ? { duration: 0 } : spring}
                />
              )}
              {isHovered && (
                <motion.span
                  layoutId="seg-hover"
                  className="sv-pill-ghost"
                  transition={reduced ? { duration: 0 } : spring}
                />
              )}
              <span className="relative z-1 inline-flex items-center gap-1.5">
                {opt.label}
                {typeof opt.badge === 'number' && opt.badge > 0 && (
                  <span className="sv-pill-count">{opt.badge}</span>
                )}
              </span>
            </motion.button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

export function Card({
  className = '',
  lift = false,
  ...props
}: HTMLMotionProps<'div'> & { lift?: boolean }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      variants={reduced ? still : rise}
      {...props}
      className={`bento ${lift ? 'bento-lift' : ''} ${className}`}
    />
  )
}

export function RevealRow(props: HTMLMotionProps<'div'>) {
  const reduced = useReducedMotion()
  const [seen, setSeen] = useState(false)
  return (
    <motion.div
      {...props}
      initial={reduced ? false : 'hidden'}
      whileInView="visible"
      animate={reduced || seen ? 'visible' : 'hidden'}
      variants={reduced ? still : cascade}
      viewport={{ once: true, amount: 0.1 }}
      onViewportEnter={() => setSeen(true)}
      onFocusCapture={() => setSeen(true)}
    />
  )
}

export function PageHeading({
  title,
  emphasis,
  eyebrow,
  description,
  actions,
}: {
  title: string
  emphasis: string
  eyebrow?: string
  description?: ReactNode
  actions?: ReactNode
}) {
  const reduced = useReducedMotion()
  return (
    <motion.header className="page-heading" variants={reduced ? still : cascade}>
      <div>
        {eyebrow && (
          <motion.p variants={reduced ? still : rise} className="eyebrow page-eyebrow">
            <span aria-hidden />
            {eyebrow}
          </motion.p>
        )}
        <h1>
          <motion.span variants={reduced ? still : rise}>{title}</motion.span>{' '}
          <motion.em
            variants={
              reduced
                ? still
                : {
                    hidden: rise.hidden,
                    visible: {
                      opacity: 1,
                      y: 0,
                      filter: 'blur(0px)',
                      transition: { duration: 0.43, delay: 0.05, ease },
                    },
                  }
            }
          >
            <span className="float-text">{emphasis}</span>
          </motion.em>
        </h1>
        {description && (
          <motion.p className="page-description" variants={reduced ? still : rise}>
            {description}
          </motion.p>
        )}
      </div>
      {actions && (
        <motion.div className="toolbar page-actions" variants={reduced ? still : rise}>
          {actions}
        </motion.div>
      )}
    </motion.header>
  )
}

export function Tabs<T extends string>({
  value,
  items,
  onChange,
}: {
  value: T
  items: { key: T; label: ReactNode }[]
  onChange: (key: T) => void
}) {
  const [hovered, setHovered] = useState<T>()
  const reduced = useReducedMotion()
  const id = useId()
  return (
    <LayoutGroup id={id}>
      <nav className="main-nav" aria-label="Điều hướng chính" onPointerLeave={() => setHovered(undefined)}>
        {items.map(item => (
          <motion.button
            type="button"
            key={item.key}
            aria-current={item.key === value ? 'page' : undefined}
            onClick={() => {
              if (item.key !== value) playTapticTick(0.55)
              onChange(item.key)
            }}
            whileTap={reduced ? undefined : { scale: 0.95 }}
            onPointerEnter={event => {
              if (event.pointerType !== 'touch') setHovered(item.key)
            }}
            onFocus={() => setHovered(item.key)}
            onBlur={() => setHovered(undefined)}
          >
            {item.key === value && (
              <motion.span
                layoutId="active"
                aria-hidden
                className="selected-pill"
                transition={reduced ? { duration: 0 } : spring}
              />
            )}
            {item.key === hovered && item.key !== value && (
              <motion.span
                layoutId="hover"
                aria-hidden
                className="ghost-pill"
                transition={reduced ? { duration: 0 } : spring}
              />
            )}
            {item.label}
          </motion.button>
        ))}
      </nav>
    </LayoutGroup>
  )
}

export function Popover({
  open,
  label,
  alignRight,
  children,
}: {
  open: boolean
  label: string
  alignRight?: boolean
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`popover ${alignRight ? 'popover-right' : ''}`}
          role="group"
          aria-label={label}
          initial={reduced ? false : { y: -6, opacity: 0, scale: 0.96, filter: 'blur(6px)' }}
          animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
          transition={reduced ? { duration: 0 } : spring}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Modal({
  title,
  children,
  onClose,
  className = '',
  wide = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  className?: string
  wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    const trigger = document.activeElement
    if (!el.open) el.showModal()
    document.body.classList.add('modal-open')
    return () => {
      if (el.open) el.close()
      document.body.classList.remove('modal-open')
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }
  }, [])

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={`dialog ${wide ? 'dialog-wide' : ''} ${className}`}
      onCancel={event => {
        event.preventDefault()
        onClose()
      }}
      onClick={event => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
      <motion.div
        className="dialog-surface"
        initial={reduced ? false : { opacity: 0, scale: 0.975, y: 9, filter: 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.24, ease }}
      >
        <div className="dialog-heading">
          <h2 id={titleId}>{title}</h2>
          <Button variant="icon" onClick={onClose} aria-label="Đóng hộp thoại">
            <X size={18} />
          </Button>
        </div>
        {children}
      </motion.div>
    </dialog>,
    document.body,
  )
}
