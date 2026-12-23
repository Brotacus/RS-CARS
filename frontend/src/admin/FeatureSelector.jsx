import {groupedFeatures} from '../api/vehicleDetails'

export default function FeatureSelector({options,value,change}) {
  return <div className="features">{groupedFeatures(options).map(([group,items])=><fieldset key={group}>
    <legend>{group}</legend>
    {items.map(f=><label key={f.id}>
      <input type="checkbox" checked={value.includes(f.id)} onChange={e=>change(
        e.target.checked ? [...value,f.id] : value.filter(id=>id!==f.id)
      )}/>{f.name}
    </label>)}
  </fieldset>)}</div>
}
