'use client'

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

/** The class of a text input, select or textarea, for places that already write the element. */
export const field = 'ds-field'

export const Input = ({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) => <input {...rest} className={`ds-field ${className}`} />
export const Select = ({ className = '', compact, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { compact?: boolean }) => <select {...rest} className={`ds-field ${className}`} data-size={compact ? 'sm' : undefined} />
export const Textarea = ({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...rest} className={`ds-field ${className}`} />

/** A label above a control, in the secondary text level. */
export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`grid gap-1 ${className}`}>
      <span className="ds-subtitle">{label}</span>
      {children}
    </label>
  )
}

/** An on/off switch. `label` is the accessible name. */
export function Switch({ checked, onChange, label, className = '', ...rest }: { checked: boolean; onChange(next: boolean): void; label: string; className?: string } & Omit<InputHTMLAttributes<HTMLButtonElement>, 'onChange' | 'checked'>) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} {...(rest as object)} className={`ds-switch ${className}`} onClick={() => onChange(!checked)} />
}
