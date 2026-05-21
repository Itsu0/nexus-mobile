'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useStore, DEFAULT_SETTINGS, type UserSettings } from '@/lib/store'
import { api, tokenStore, BASE } from '@/lib/api'
import { useSocket } from '@/hooks/useSocket'
import { applyColorTheme } from '@/lib/themes'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const {
    setAuth, clearAuth, setServers, setChannels, setMembers,
    setCurrentServer, setCurrentChannel, setCurrentUserStatus,
    updateMemberStatus, token, setUserSettings,
  } = useStore()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const { on, off } = useSocket()

  useEffect(() => {
    const handler = (data: { userId: string; status: string }) => {
      updateMemberStatus(data.userId, data.status)
    }
    on('USER_STATUS', handler)
    return () => off('USER_STATUS', handler)
  }, [on, off, updateMemberStatus])

  useEffect(() => {
    const storedToken = tokenStore.get()
    if (!storedToken) {
      router.push('/auth/login')
      return
    }

    api.auth.me(storedToken)
      .then(async ({ user }) => {
        setAuth(storedToken, { ...user, status: 'online' })
        setCurrentUserStatus('online')

        try {
          const sRes = await fetch(`${BASE}/api/user/settings`, {
            headers: { Authorization: `Bearer ${storedToken}` },
          })
          const sData = await sRes.json()
          let settings: UserSettings = { ...DEFAULT_SETTINGS, ...sData.settings }
          if (settings.vadThreshold > 15) settings = { ...settings, vadThreshold: 0 }
          setUserSettings(settings)
          applyColorTheme(settings.colorTheme ?? 'ember')
        } catch {}

        await fetch(`${BASE}/api/auth/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${storedToken}` },
          body: JSON.stringify({ status: 'online' }),
        }).catch(() => {})

        const res = await fetch(`${BASE}/api/servers`, {
          headers: { Authorization: `Bearer ${storedToken}` },
        })
        const data = await res.json()
        const servers = data.servers ?? []
        setServers(servers)

        if (servers.length > 0) {
          const first = servers[0]
          setCurrentServer(first.id)
          const srvRes = await fetch(`${BASE}/api/servers/${first.id}`, {
            headers: { Authorization: `Bearer ${storedToken}` },
          })
          const srvData = await srvRes.json()
          setChannels(first.id, srvData.channels ?? [])
          setMembers(first.id, srvData.members ?? [])
          const firstText = (srvData.channels ?? []).find(
            (c: any) => c.type === 'text' || c.type === 'announcement'
          )
          if (firstText) setCurrentChannel(firstText.id)
        }

        setReady(true)
      })
      .catch(() => {
        clearAuth()
        router.push('/auth/login')
      })
  }, [])

  if (!ready) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100dvh', flexDirection: 'column', gap: 16,
        background: 'var(--eb-bg0)',
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 16,
          background: 'linear-gradient(135deg,#dc2626,#f59e0b)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, fontWeight: 700, color: '#fff',
        }}>N</div>
        <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--eb-text3)" strokeWidth="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
      </div>
    )
  }

  return <>{children}</>
}
