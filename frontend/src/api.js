let token = localStorage.getItem('t') || '';

export const getToken = () => token;
export const setToken = (t) => {
  token = t || '';
  if (t) localStorage.setItem('t', t);
  else localStorage.removeItem('t');
};

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Something went wrong');
  return json;
}

// Opens an uploaded offer letter (needs the auth header, so fetch -> blob -> new tab)
export async function openLetter(id) {
  const res = await fetch(`/api/offers/${id}/file`, { headers: { Authorization: 'Bearer ' + token } });
  if (!res.ok) throw new Error('File not available');
  window.open(URL.createObjectURL(await res.blob()));
}
