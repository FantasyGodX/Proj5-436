import { supabase } from './supabase.js';

const API_URL = import.meta.env.VITE_API_URL;

// Sends a request to our API. If the user is logged in, attaches their token.
async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';

  if (auth) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('You need to log in first.');
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Could not reach the server. Try again in a moment.');
  }

  if (res.status === 204) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) throw new Error('Your session expired. Please log in again.');
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

export const listQuests = () => request('/quests');
export const listMyQuests = () => request('/quests/mine', { auth: true });
export const createQuest = (quest) => request('/quests', { method: 'POST', body: quest, auth: true });
export const updateQuest = (id, changes) =>
  request(`/quests/${id}`, { method: 'PATCH', body: changes, auth: true });
export const deleteQuest = (id) => request(`/quests/${id}`, { method: 'DELETE', auth: true });
