
function Section({
  title,
  description,
  action,
  children,
  className = '',
  ...props
}) {
  return (
    <section
      className={`py-8 md:py-12 ${className}`}
      {...props}
    >
      {(title || description || action) && (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            {title && (
              <h2 className="text-xl font-bold text-text-primary md:text-2xl">
                {title}
              </h2>
            )}

            {description && (
              <p className="mt-2 text-sm text-text-secondary">
                {description}
              </p>
            )}
          </div>

          {action}
        </div>
      )}

      {children}
    </section>
  )
}

export default Section
