export default function FeatureSelector({options,value,change}) {
  const categories = [...new Set(options.map(f=>f.category))]
  return <div className="features">{categories.map(group=><div key={group}>
    <h3>{group}</h3>
    {options.filter(f=>f.category===group).map(f=><label key={f.id}>
      <input type="checkbox" checked={value.includes(f.id)} onChange={e=>change(
        e.target.checked ? [...value,f.id] : value.filter(id=>id!==f.id)
      )}/>{f.name}
    </label>)}
  </div>)}</div>
}
