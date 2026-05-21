'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/lib/store'
import { tokenStore, BASE } from '@/lib/api'
import { applyColorTheme, THEME_META } from '@/lib/themes'
import { LogOut, Palette, Bell, Info, ChevronRight, Check } from 'lucide-react'

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function statusLabel(status: string) {
  if (status === 'online')  return 'Online'
  if (status === 'idle')    return 'Nieaktywny'
  if (status === 'dnd')     return 'Nie przeszkadzać'
  return 'Offline'
}

function statusColor(status: string) {
  if (status === 'online')  return 'var(--eb-online)'
  if (status === 'idle')    return '#f59e0b'
  if (status === 'dnd')     return 'var(--eb-accent2)'
  return 'var(--eb-text3)'
}

export function ProfileTab() {
  const { currentUser, userSettings, patchUserSettings, clearAuth } = useStore()
  const router = useRouter()
  const [view, setView] = useState<'main' | 'theme' | 'status'>('main')

  async function setStatus(status: string) {
    const token = tokenStore.get()
    if (!token) return
    useStore.getState().setCurrentUserStatus(status)
    await fetch(`${BASE}/api/auth/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    }).catch(() => {})
    setView('main')
  }

  function selectTheme(themeId: string) {
    patchUserSettings({ colorTheme: themeId })
    applyColorTheme(themeId)
    const token = tokenStore.get()
    if (token) {
      fetch(`${BASE}/api/user/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...userSettings, colorTheme: themeId }),
      }).catch(() => {})
    }
  }

  function handleLogout() {
    const token = tokenStore.get()
    if (token) {
      fetch(`${BASE}/api/auth/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: 'offline' }),
      }).catch(() => {})
    }
    clearAuth()
    router.push('/auth/login')
  }

  if (view === 'theme') {
    return (
      <div className="mob-panel">
        <div className="mob-header">
          <button className="mob-back-btn" onClick={() => setView('main')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1>Motyw kolorystyczny</h1>
        </div>
        <div className="mob-scroll">
          {Object.entries(THEME_META).map(([id, meta]) => (
            <div
              key={id}
              className="mob-setting-row"
              onClick={() => { selectTheme(id); setView('main') }}
            >
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: meta.color, flexShrink: 0,
                border: userSettings.colorTheme === id ? '2px solid white' : '2px solid transparent',
              }} />
              <span className="mob-setting-label">{meta.label}</span>
              {userSettings.colorTheme === id && <Check size={16} style={{ color: 'var(--eb-accent)' }} />}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (view === 'status') {
    const statuses = [
      { id: 'online', label: 'Online' },
      { id: 'idle',   label: 'Nieaktywny' },
      { id: 'dnd',    label: 'Nie przeszkadzać' },
      { id: 'offline', label: 'Niewidoczny' },
    ]
    return (
      <div className="mob-panel">
        <div className="mob-header">
          <button className="mob-back-btn" onClick={() => setView('main')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1>Status</h1>
        </div>
        <div className="mob-scroll">
          {statuses.map(s => (
            <div key={s.id} className="mob-setting-row" onClick={() => setStatus(s.id)}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: statusColor(s.id), flexShrink: 0 }} />
              <span className="mob-setting-label">{s.label}</span>
              {currentUser?.status === s.id && <Check size={16} style={{ color: 'var(--eb-accent)' }} />}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!currentUser) return null

  return (
    <div className="mob-panel">
      <div className="mob-scroll">
        <div style={{ padding: '28px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <div className="mob-profile-avatar" style={{ background: currentUser.avatar_color }}>
              {currentUser.avatar_url ? (
                <img src={currentUser.avatar_url} alt={currentUser.display_name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              ) : getInitials(currentUser.display_name)}
            </div>
            <div style={{
              position: 'absolute', bottom: 2, right: 2,
              width: 16, height: 16, borderRadius: '50%',
              background: statusColor(currentUser.status),
              border: '2.5px solid var(--eb-bg0)',
            }} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--eb-text1)' }}>
              {currentUser.display_name}
              {(currentUser.is_dev === 1 || currentUser.is_dev === true) && (
                <span style={{ marginLeft: 8, fontSize: 11, background: 'var(--eb-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>DEV</span>
              )}
            </div>
            <div style={{ fontSize: 13, color: 'var(--eb-text3)', marginTop: 2 }}>@{currentUser.username}</div>
            {currentUser.custom_status && (
              <div style={{ fontSize: 13, color: 'var(--eb-text2)', marginTop: 4 }}>{currentUser.custom_status}</div>
            )}
          </div>
          <div
            onClick={() => setView('status')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
              padding: '6px 14px', borderRadius: 20,
              background: 'var(--eb-bg3)', border: '1px solid var(--eb-border)',
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor(currentUser.status) }} />
            <span style={{ fontSize: 13, color: 'var(--eb-text2)' }}>{statusLabel(currentUser.status)}</span>
          </div>
        </div>

        <div className="mob-divider" />

        <div className="mob-section-label">Ustawienia</div>

        <div className="mob-setting-row" onClick={() => setView('theme')}>
          <div className="mob-setting-icon"><Palette size={18} /></div>
          <span className="mob-setting-label">Motyw</span>
          <span className="mob-setting-value">{THEME_META[userSettings.colorTheme]?.label ?? 'Ember'}</span>
          <ChevronRight size={14} style={{ color: 'var(--eb-text3)' }} />
        </div>

        <div className="mob-divider" />

        <div className="mob-section-label">Informacje</div>

        <div className="mob-setting-row">
          <div className="mob-setting-icon"><Info size={18} /></div>
          <div style={{ flex: 1 }}>
            <span className="mob-setting-label" style={{ display: 'block' }}>Nexus Mobile</span>
            <span style={{ fontSize: 12, color: 'var(--eb-text3)' }}>v1.0.0 — PWA</span>
          </div>
        </div>

        <div className="mob-divider" style={{ marginTop: 16 }} />

        <div className="mob-setting-row" onClick={handleLogout} style={{ cursor: 'pointer' }}>
          <div className="mob-setting-icon" style={{ background: 'rgba(220,38,38,0.15)', color: '#f87171' }}>
            <LogOut size={18} />
          </div>
          <span className="mob-setting-label" style={{ color: '#f87171' }}>Wyloguj się</span>
        </div>

        <div style={{ height: 24 }} />
      </div>
    </div>
  )
}
