const categories = ['Audio și conectivitate','Confort','Siguranță','Exterior','Altele']

export function groupedFeatures(features) {
  const groups = new Map(categories.map(name=>[name,[]]))
  for(const feature of features) {
    const category = feature.category==='Multimedia' ? categories[0] : feature.category
    const list = groups.get(category) ?? groups.get('Altele')
    list.push(feature)
  }
  return [...groups].filter(([,items])=>items.length)
}

// No timezone conversion or invented day for a month-only registration.
export function registrationLabel(month) {
  if(!month)return ''
  const [year,number] = month.split('-')
  return number+'/'+year
}
