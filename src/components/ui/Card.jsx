
function Card({
  children,
  className = '',
  padding = 'md',
  ...props
}) {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  }

  return (
    <div
      className={`
        rounded-xl
        border border-border
        bg-surface
        shadow-sm
        ${paddings[padding] ?? paddings.md}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
}

export default Card
