'use client'
import { useState, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api, tokenStore } from '@/lib/api'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '' })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token } = await api.auth.register(form)
      tokenStore.set(token)
      router.push('/app')
    } catch (err: any) {
      setError(err.message ?? 'Błąd rejestracji')
    } finally {
      setLoading(false)
    }
  }

  const field = (key: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--eb-text2)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        {label}
      </label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        required
        placeholder={placeholder}
        style={{
          background: 'var(--eb-bg2)',
          border: '1px solid var(--eb-border2)',
          borderRadius: 10,
          padding: '12px 16px',
          color: 'var(--eb-text1)',
          fontSize: 16,
          outline: 'none',
          width: '100%',
        }}
      />
    </div>
  )

  return (
    <div className="mob-screen" style={{ justifyContent: 'center', alignItems: 'center', padding: '24px 20px', overflowY: 'auto' }}>
      <div style={{ width: '100%', maxWidth: 420, paddingBottom: 24 }}>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 18,
            background: 'linear-gradient(135deg,#dc2626,#f59e0b)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 12px', fontSize: 22, fontWeight: 700, color: '#fff',
          }}>N</div>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--eb-text1)' }}>Utwórz konto</h1>
          <p style={{ fontSize: 13, color: 'var(--eb-text2)', marginTop: 4 }}>Dołącz do Nexus już dziś</p>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {field('username',    'Nazwa użytkownika', 'text',     'np. yatsu123')}
          {field('displayName', 'Wyświetlana nazwa',  'text',     'Twoja nazwa')}
          {field('email',       'Email',              'email',    'twoj@email.com')}
          {field('password',    'Hasło',              'password', '••••••••')}

          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 14px', borderRadius: 10,
              background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.3)',
              color: '#f87171', fontSize: 13,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg,#dc2626,#f59e0b)',
              border: 'none', borderRadius: 12,
              padding: '14px 20px',
              color: '#fff', fontSize: 15, fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              marginTop: 4,
            }}
          >
            {loading ? (
              <>
                <svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                </svg>
                Rejestracja...
              </>
            ) : 'Zarejestruj się'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--eb-text2)' }}>
          Masz już konto?{' '}
          <Link href="/auth/login" style={{ color: 'var(--eb-accent)', fontWeight: 600 }}>
            Zaloguj się
          </Link>
        </p>

      </div>
    </div>
  )
}
