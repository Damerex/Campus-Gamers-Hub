
function Container({
  children,
  size = 'xl',
  className = '',
  ...props
}) {
  const sizes = {
    md: 'max-w-3xl',
    lg: 'max-w-5xl',
    xl: 'max-w-7xl',
    full: 'max-w-none',
  }

  return (
    <div
      className={`
        mx-auto w-full px-4 sm:px-6 lg:px-8
        ${sizes[size] ?? sizes.xl}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
}

export default Container
