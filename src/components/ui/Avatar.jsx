
const sizes = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
  '2xl': 'h-28 w-28 text-3xl',
}

function Avatar({
  src,
  name = 'Player',
  size = 'md',
  className = '',
  ...props
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  return (
    <div
      className={`
        relative inline-flex shrink-0 items-center justify-center
        overflow-hidden rounded-full
        border border-border
        bg-primary/15
        font-bold text-purple-300
        ${sizes[size] ?? sizes.md}
        ${className}
      `}
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt={`${name}'s avatar`}
          className="h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />
      ) : (
        initials || '?'
      )}
    </div>
  )
}

export default Avatar
