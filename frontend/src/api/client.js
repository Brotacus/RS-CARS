let csrf = ''
export const setCsrf = value => { csrf = value }

export async function api(path, method = 'GET', payload, signal) {
  const headers = {}
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf
  const form = payload instanceof FormData
  if (payload && !form) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch('/api' + path, { method, headers, signal, credentials: 'same-origin',
      body: form ? payload : JSON.stringify(payload) })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Nu s-a putut contacta serverul. Verifică conexiunea și încearcă din nou.')
  }
  if (res.status === 204) return
  const body = await res.json().catch(() => null)
  if (res.ok && body) return body
  if ((res.status === 401 || res.status === 403) && path.startsWith('/admin/'))
    window.dispatchEvent(new Event('session-expired'))
  let message = body?.errors?.[0]?.message || body?.detail
  if (typeof message !== 'string' || res.status >= 500) message = 'Serverul nu a răspuns corect. Încearcă din nou.'
  if (res.status === 413) message = 'Fotografiile sunt prea mari. Redu dimensiunea sau numărul lor.'
  throw Object.assign(new Error(message), {status:res.status})
}
