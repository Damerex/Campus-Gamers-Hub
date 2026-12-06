
const variants = {
  primary:
    'bg-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/20',

  secondary:
    'bg-secondary text-white hover:bg-blue-700',

  outline:
    'border border-border bg-transparent text-text-primary hover:bg-surface-elevated',

  danger:
    'bg-error text-white hover:bg-red-600',
}

const sizes = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
}

function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-lg font-semibold
        transition-colors duration-200
        focus-visible:outline-2 focus-visible:outline-offset-2
        focus-visible:outline-primary
        disabled:cursor-not-allowed disabled:opacity-50
        ${variants[variant] ?? variants.primary}
        ${sizes[size] ?? sizes.md}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
