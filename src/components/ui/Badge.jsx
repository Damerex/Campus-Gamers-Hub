
const variants = {
  default: 'bg-surface-elevated text-text-secondary border-border',
  primary: 'bg-primary/15 text-purple-300 border-primary/30',
  success: 'bg-success/15 text-green-400 border-success/30',
  warning: 'bg-warning/15 text-amber-400 border-warning/30',
  danger: 'bg-error/15 text-red-400 border-error/30',
  info: 'bg-secondary/15 text-blue-400 border-secondary/30',
}

function Badge({
  children,
  variant = 'default',
  className = '',
  ...props
}) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full border px-3 py-1
        text-xs font-medium whitespace-nowrap
        ${variants[variant] ?? variants.default}
        ${className}
      `}
      {...props}
    >
      {children}
    </span>
  )
}

export default Badge
