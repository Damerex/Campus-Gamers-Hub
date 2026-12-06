
import { useId } from 'react'

function Input({
  label,
  hint,
  error,
  id,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const messageId = `${inputId}-message`

  return (
    <div className="w-full space-y-2">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-text-primary"
        >
          {label}
          {required && <span className="ml-1 text-error">*</span>}
        </label>
      )}

      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        className={`
          w-full rounded-lg border bg-surface px-4 py-3
          text-sm text-text-primary
          placeholder:text-text-muted
          outline-none transition-all duration-200
          focus:border-primary focus:ring-2 focus:ring-primary/20
          disabled:cursor-not-allowed disabled:opacity-50
          ${error ? 'border-error focus:border-error focus:ring-error/20' : 'border-border'}
          ${className}
        `}
        {...props}
      />

      {(error || hint) && (
        <p
          id={messageId}
          className={`text-xs ${error ? 'text-error' : 'text-text-muted'}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  )
}

export default Input
