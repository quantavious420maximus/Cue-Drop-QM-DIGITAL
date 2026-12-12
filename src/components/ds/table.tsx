import { Children, cloneElement, isValidElement, type HTMLAttributes, type ReactElement, type ReactNode, type TdHTMLAttributes, type ThHTMLAttributes } from 'react'
import { TableMore, TableSearch } from './table-tools'

/** What a cell is on a phone, where a row is two lines: its name, its one number, one line of the rest, its one action. `detail` stays on the wide screen. */
export type CellRole = 'primary' | 'value' | 'meta' | 'action' | 'detail'

type Props = { children?: ReactNode }
const kids = (node: ReactNode): ReactElement<Props & Record<string, unknown>>[] => Children.toArray(node).filter((c): c is ReactElement<Props & Record<string, unknown>> => isValidElement(c))
const textOf = (node: ReactNode): string => Children.toArray(node).map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : '')).join('').trim()

/**
 * The rows a table was given directly, with the name of its column written on every cell (the phone list prints it in front of the
 * value: always in a row that has no roles, and where a meta cell asks for it with `labelled`). Done while rendering, so the first paint already has it; a row that comes from its own component
 * is left as it is and CSS still lays it out.
 */
function labelled(children: ReactNode): { children: ReactNode; rows: number | null } {
  const parts = Children.toArray(children)
  const els = parts.filter((c): c is ReactElement<Props & Record<string, unknown>> => isValidElement(c))
  const head = els.find((c) => c.type === 'thead')
  const body = els.find((c) => c.type === 'tbody')
  if (!body) return { children, rows: null }
  const heads = head ? kids(kids(head.props.children)[0]?.props.children).map((th) => textOf(th.props.children)) : []
  const bodyParts = Children.toArray(body.props.children)
  let opaque = false
  const rows = bodyParts.map((row) => {
    if (!isValidElement<Props>(row) || row.type !== 'tr') {
      opaque = true
      return row
    }
    const cells = Children.toArray(row.props.children)
    const plain = cells.every((c) => isValidElement<Record<string, unknown>>(c) && (c.type === Td || c.type === 'td'))
    if (!plain || heads.length === 0) return row
    return cloneElement(row, undefined, cells.map((c, i) => (i === 0 || !heads[i] ? c : cloneElement(c as ReactElement<Record<string, unknown>>, { 'data-label': heads[i] }))))
  })
  return { children: parts.map((c) => (c === body ? cloneElement(body, undefined, rows) : c)), rows: opaque ? null : bodyParts.length }
}

interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /** The table sits inside a card: no surface, border or shadow of its own. */
  bare?: boolean
  /** On a phone only this many rows show, with a button for the rest. */
  phoneLimit?: 10 | 15 | 20
  /** A search field above the table, shown once it has more than 20 rows. */
  search?: boolean
}

/**
 * A table: a card with a sticky header, hairline rows and a hover row. On a narrow screen CSS turns it into one grouped list of
 * two-line rows (ds.css); `className` goes on the surface around the table, so a margin moves the whole card.
 */
export function Table({ className = '', bare, phoneLimit, search, children, ...rest }: TableProps) {
  const body = labelled(children)
  return (
    <>
      {search && <TableSearch />}
      <div className={`ds-table-wrap ${className}`} data-bare={bare ? '' : undefined}>
        <table {...rest} className="ds-table" data-phone-limit={phoneLimit} data-collapsed={phoneLimit ? '' : undefined}>
          {body.children}
        </table>
      </div>
      {phoneLimit && <TableMore rest={body.rows === null ? null : Math.max(0, body.rows - phoneLimit)} />}
    </>
  )
}
/** `num` right-aligns a column of numbers and sets them in tabular figures. */
export const Th = ({ className = '', num, role, ...rest }: Omit<ThHTMLAttributes<HTMLTableCellElement>, 'role'> & { num?: boolean; role?: CellRole }) => <th {...rest} className={className} data-num={num ? '' : undefined} data-role={role} />
export const Td = ({ className = '', num, role, labelled, ...rest }: Omit<TdHTMLAttributes<HTMLTableCellElement>, 'role'> & { num?: boolean; role?: CellRole; /** On a phone, a meta cell with the name of its column in front („Alocat: 12.000 lei”). */ labelled?: boolean }) => <td {...rest} className={className} data-num={num ? '' : undefined} data-role={role} data-show-label={labelled ? '' : undefined} />
