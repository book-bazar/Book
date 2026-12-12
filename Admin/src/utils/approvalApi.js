import { API_BASE_URL } from '../constants'
import { supabase } from '../config/supabase'

async function getAdminAuthToken() {
  try {
    const { data } = await supabase.auth.getSession()
    if (data?.session?.access_token) {
      return data.session.access_token
    }
  } catch {
    // Fallback to stored token
  }
  return localStorage.getItem('token') || ''
}

export async function approveAccountViaApi(accountType, id) {
  const token = await getAdminAuthToken()
  const segment = accountType === 'author' ? 'authors' : 'vendors'
  const response = await fetch(`${API_BASE_URL}/${segment}/${id}/approve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Failed to approve ${accountType}`)
  }

  return payload
}
