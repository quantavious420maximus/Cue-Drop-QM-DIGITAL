'use client'

import { useRef, useState, type ReactNode } from 'react'
import type { ButtonSize, ButtonVariant } from './button'
import { ConfirmDialog } from './confirm-dialog'

/**
 * The submit button of a form whose action cannot be taken back (ending, removing, replacing codes): the press asks first, in a confirmation
 * dialog that says what happens; „yes” sends the very same form, with this button as its submitter. Without scripts the button sends the form
 * directly, as before. The dialog opens with the focus on the safe button and gives the focus back when it closes.
 */
export function ConfirmSubmit({
  children,
  title,
  subtitle,
  text,
  confirmLabel,
  cancelLabel,
  variant = 'secondary',
  size = 'md',
  className = '',
  ...rest
}: {
  /** The text of the button. */
  children: ReactNode
  /** The question, as the title of the dialog. */
  title: string
  /** One quiet line under the question: what it is about. */
  subtitle?: ReactNode
  /** What happens, in a sentence or two. */
  text: ReactNode
  confirmLabel: string
  cancelLabel: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  name?: string
  value?: string
  disabled?: boolean
  'data-testid'?: string
  'aria-label'?: string
}) {
  const button = useRef<HTMLButtonElement>(null)
  const [ask, setAsk] = useState(false)
  return (
    <>
      <button
        ref={button}
        type="submit"
        className={`ds-btn ${className}`}
        data-variant={variant}
        data-size={size}
        aria-haspopup="dialog"
        {...rest}
        onClick={(e) => {
          e.preventDefault()
          // the browser's own checks (a required field) speak before the question does
          if (e.currentTarget.form && !e.currentTarget.form.reportValidity()) return
          setAsk(true)
        }}
      >
        {children}
      </button>
      {ask && (
        <ConfirmDialog
          title={title}
          subtitle={subtitle}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          onCancel={() => setAsk(false)}
          onConfirm={() => {
            setAsk(false)
            // a scripted submit does not pass through the click above, so it goes straight to the form's action, with this button's name and value
            button.current?.form?.requestSubmit(button.current)
          }}
        >
          {text}
        </ConfirmDialog>
      )}
    </>
  )
}
