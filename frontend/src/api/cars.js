import {api} from './client'
export const cars = {
  list: (query, signal) => api('/admin/search', 'POST', query, signal),
  status: (id, status) => api('/admin/cars/'+id+'/status', 'PATCH', {status}),
  remove: id => api('/admin/cars/'+id+'?confirm=true', 'DELETE'),
  save(id, car, updated_at, gallery) {
    const body = new FormData()
    body.append('data', JSON.stringify({
      car, updated_at, order:gallery.map(p => p.id ?? null),
      cover:gallery.length ? gallery.findIndex(p => p.is_main) : null,
    }))
    for (const p of gallery) if (p.file) body.append('files', p.file)
    return api('/admin/listings' + (id ? '/'+id : ''), id ? 'PUT' : 'POST', body)
  },
}
export const statuses = {
  available:'Disponibil', reserved:'Rezervat', sold:'Vândut', coming_soon:'În curând'
}
export const nameOf = c => c.make + ' ' + c.model
export const priceOf = c => (c.price_cents/100).toLocaleString('ro-RO',{maximumFractionDigits:2}) + ' €'
export const kmOf = c => c.mileage.toLocaleString('ro-RO') + ' km'
