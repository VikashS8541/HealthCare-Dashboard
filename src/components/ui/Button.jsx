const VARIANTS = {
  primary: 'bg-accent text-white hover:bg-accent-strong',
  dark: 'bg-ink text-surface hover:bg-ink/85',
  secondary: 'bg-shell text-ink hover:bg-line',
  outline: 'border border-line bg-surface text-ink hover:bg-shell',
  danger: 'bg-danger text-white hover:bg-danger-strong',
  ghost: 'text-subtle hover:bg-shell',
}

const SIZES = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-14 px-6 text-base',
}

export default function Button({ variant = 'primary', size = 'md', icon: Icon, className = '', children, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={size === 'lg' ? 20 : 18} strokeWidth={2.2} aria-hidden="true" />}
      {children}
    </button>
  )
}
