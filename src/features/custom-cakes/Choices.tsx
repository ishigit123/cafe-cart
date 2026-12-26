import type { Option } from '../../types/index'
import s from './Cakes.module.css'

export function Choices({label, options, value, select, other, update}: {
  label: string; options: Option[]; value?: string; select: (id:string) => void
  other?: string; update?: (value:string) => void
}) {
  const choices = update && !options.some(o => o.id === 'other') ? [...options,{id:'other',label:'Other'}] : options
  return <fieldset>
    <legend>{label}</legend>
    <div className={s.chips}>
      {choices.map(o => <button type="button" key={o.id} aria-pressed={value === o.id}
        onClick={() => { if (value !== o.id) select(o.id) }}>{o.label}</button>)}
    </div>
    {update && value === 'other' && <label>Other {label.toLowerCase()}
      <input maxLength={60} value={other ?? ''} onChange={e => update(e.target.value)}/>
    </label>}
  </fieldset>
}
