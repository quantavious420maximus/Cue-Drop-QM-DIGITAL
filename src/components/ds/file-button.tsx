'use client'

import { useState, type InputHTMLAttributes } from 'react'
import { useT } from '../../lib/i18n/client'

/**
 * Choosing a file, in the look and the language of the app: the browser's own control (which says „Choose File” in the browser's language) is
 * kept for the keyboard and the screen reader but not drawn; what shows is a button and, next to it, the name of the file that was chosen.
 * `label` is what the button says; every other attribute goes to the input (accept, multiple, a test id).
 */
export function FileButton({ label, onFiles, className = '', ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'className'> & { label?: string; onFiles(files: FileList | null): void; className?: string }) {
  const { t } = useT()
  const [names, setNames] = useState('')
  return (
    <span className={`ds-file ${className}`}>
      <label className="ds-btn ds-file-btn" data-variant="secondary" data-size="md">
        <input
          {...rest}
          type="file"
          className="sr-only"
          onChange={(e) => {
            setNames(Array.from(e.target.files ?? []).map((f) => f.name).join(', '))
            onFiles(e.target.files)
          }}
        />
        {label ?? t('file.choose')}
      </label>
      <span className="ds-body ds-file-name" aria-live="polite">{names || t('file.none')}</span>
    </span>
  )
}
