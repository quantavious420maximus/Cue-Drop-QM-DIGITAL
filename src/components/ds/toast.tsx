import type { HTMLAttributes } from 'react'

/** A notification: a translucent card that drops in from the top. */
export const Toast = ({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) => <div {...rest} className={`ds-toast ${className}`} />
