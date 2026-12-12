import Link from 'next/link'
import { departmentLine } from '../../domain/structura/labels'
import type { MapData } from '../../domain/structura/map-data'
import { Button } from '../ui/button'
import { field } from '../ui/field'

/** The department picker at the side of the map, a plain GET form (no script), and the line about the department that is picked. */
export function MapControls({ data, selected }: { data: MapData; selected: string | null }) {
  const line = departmentLine(data)
  return (
    <div className="grid gap-3 text-sm">
      <form action="/consola" method="get" className="grid gap-2">
        {selected && <input type="hidden" name="punct" value={selected} />}
        <label className="grid gap-1">
          <span className="text-ink-3">Arată un departament pe teren</span>
          <select name="dep" defaultValue={data.department_id ?? ''} className={field} aria-label="Departament">
            <option value="">Toate departamentele</option>
            {data.departments.map((d) => (
              <option key={d.id} value={d.id}>{`${d.code} · ${d.name} (${d.on_ground})`}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Arată</Button>
          {data.department_id && <Link href={selected ? `/consola?punct=${encodeURIComponent(selected)}` : '/consola'} className="inline-flex items-center rounded-full border border-edge px-4 py-1.5 text-sm font-semibold hover:bg-hover">Toate</Link>}
        </div>
      </form>
      {line && <p role="status" data-testid="linie-departament" className="rounded-ctl border border-edge bg-sunken p-3">{line}</p>}
      <p className="text-xs text-ink-3">
        Fiecare punct colorat e un om de tură acum, fiecare culoare un departament. Posturile de la clădirea de comandă nu apar pe teren: le găsești în panoul clădirii. Date de test.
      </p>
    </div>
  )
}
