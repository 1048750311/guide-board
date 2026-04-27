import { redirect } from 'next/navigation'
import { getSession } from './session'

export async function requirePin() {
  const session = await getSession()
  if (!session.pinAuth && !session.adminAuth) {
    redirect('/')
  }
  return session
}

export async function requireAdmin() {
  const session = await getSession()
  if (!session.adminAuth) {
    redirect('/admin/login')
  }
  return session
}
