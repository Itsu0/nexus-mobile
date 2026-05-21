'use client'
import { useState } from 'react'
import { useStore, type RealServer, type RealMember } from '@/lib/store'
import { tokenStore, BASE } from '@/lib/api'
import { Users, ChevronRight, Copy, Check, Plus, X } from 'lucide-react'

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function statusColor(status: string) {
  if (status === 'online')  return 'var(--eb-online)'
  if (status === 'idle')    return '#f59e0b'
  if (status === 'dnd')     return 'var(--eb-accent2)'
  return 'var(--eb-text3)'
}

function Avatar({ name, color, url, size = 36 }: { name: string; color: string; url?: string | null; size?: number }) {
  if (url) {
    return (
      <img src={url} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    )
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 700, color: '#fff', flexShrink: 0,
    }}>
      {getInitials(name)}
    </div>
  )
}

export function ServersTab() {
  const { servers, currentServerId, setCurrentServer, setChannels, setMembers, setServers, members, token } = useStore()
  const [view, setView] = useState<'list' | 'members' | 'join'>('list')
  const [copied, setCopied] = useState(false)
  const [inviteInput, setInviteInput] = useState('')
  const [joinError, setJoinError] = useState('')
  const [joining, setJoining] = useState(false)

  async function handleJoin() {
    const code = inviteInput.trim()
    if (!code) return
    setJoinError('')
    setJoining(true)
    const t = tokenStore.get()
    if (!t) return
    try {
      const res = await fetch(`${BASE}/api/servers/join/${encodeURIComponent(code)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${t}` },
      })
      const data = await res.json()
      if (!res.ok) { setJoinError(data.error ?? 'Błąd'); setJoining(false); return }
      const srvRes = await fetch(`${BASE}/api/servers`, { headers: { Authorization: `Bearer ${t}` } })
      const srvData = await srvRes.json()
      setServers(srvData.servers ?? [])
      setInviteInput('')
      setView('list')
    } catch {
      setJoinError('Błąd połączenia')
    } finally {
      setJoining(false)
    }
  }

  const currentServer = servers.find(s => s.id === currentServerId)
  const currentMembers: RealMember[] = currentServerId ? (members[currentServerId] ?? []) : []

  async function selectServer(server: RealServer) {
    if (server.id === currentServerId) {
      setView('members')
      return
    }
    setCurrentServer(server.id)
    if (!token) return
    try {
      const res = await fetch(`${BASE}/api/servers/${server.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setChannels(server.id, data.channels ?? [])
      setMembers(server.id, data.members ?? [])
    } catch {}
    setView('members')
  }

  function copyInvite() {
    if (!currentServer) return
    navigator.clipboard.writeText(currentServer.invite_code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (view === 'members' && currentServer) {
    const online  = currentMembers.filter(m => m.status !== 'offline')
    const offline = currentMembers.filter(m => m.status === 'offline')

    return (
      <div className="mob-panel">
        <div className="mob-header">
          <button className="mob-back-btn" onClick={() => setView('list')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <div style={{
            width: 30, height: 30, borderRadius: 9, flexShrink: 0,
            background: currentServer.icon_color || 'var(--eb-bg4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#fff',
          }}>
            {getInitials(currentServer.name)}
          </div>
          <h1>{currentServer.name}</h1>
          <span style={{ fontSize: 12, color: 'var(--eb-text3)', flexShrink: 0 }}>
            {currentMembers.length} os.
          </span>
        </div>

        <div className="mob-scroll">
          <div style={{ padding: '12px 16px 4px' }}>
            <p style={{ fontSize: 11, color: 'var(--eb-text3)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
              Kod zaproszenia
            </p>
            <div className="mob-invite-box">
              <span className="mob-invite-code">{currentServer.invite_code}</span>
              <button onClick={copyInvite} style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied ? 'var(--eb-online)' : 'var(--eb-text3)', padding: 0 }}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>

          {online.length > 0 && (
            <>
              <div className="mob-section-label">Online — {online.length}</div>
              {online.map(m => (
                <div key={m.user_id} className="mob-row">
                  <div style={{ position: 'relative' }}>
                    <Avatar name={m.display_name || m.username} color={m.avatar_color} url={m.avatar_url} size={38} />
                    <div style={{
                      position: 'absolute', bottom: 0, right: 0,
                      width: 11, height: 11, borderRadius: '50%',
                      background: statusColor(m.status),
                      border: '2px solid var(--eb-bg0)',
                    }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--eb-text1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.nickname || m.display_name || m.username}
                      {(m.is_dev === 1 || m.is_dev === true) && (
                        <span style={{ marginLeft: 6, fontSize: 10, background: 'var(--eb-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>DEV</span>
                      )}
                    </div>
                    {m.custom_status && (
                      <div style={{ fontSize: 12, color: 'var(--eb-text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.custom_status}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}

          {offline.length > 0 && (
            <>
              <div className="mob-section-label">Offline — {offline.length}</div>
              {offline.map(m => (
                <div key={m.user_id} className="mob-row" style={{ opacity: 0.5 }}>
                  <div style={{ position: 'relative' }}>
                    <Avatar name={m.display_name || m.username} color={m.avatar_color} url={m.avatar_url} size={38} />
                    <div style={{
                      position: 'absolute', bottom: 0, right: 0,
                      width: 11, height: 11, borderRadius: '50%',
                      background: statusColor(m.status),
                      border: '2px solid var(--eb-bg0)',
                    }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--eb-text2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.nickname || m.display_name || m.username}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          <div style={{ height: 16 }} />
        </div>
      </div>
    )
  }

  if (view === 'join') {
    return (
      <div className="mob-panel">
        <div className="mob-header">
          <button className="mob-back-btn" onClick={() => { setView('list'); setJoinError('') }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1>Dołącz do serwera</h1>
        </div>
        <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 14, color: 'var(--eb-text2)' }}>Wpisz kod zaproszenia, aby dołączyć do serwera.</p>
          <input
            value={inviteInput}
            onChange={e => setInviteInput(e.target.value)}
            placeholder="Kod zaproszenia..."
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            style={{
              background: 'var(--eb-bg2)', border: '1px solid var(--eb-border2)',
              borderRadius: 10, padding: '12px 16px',
              color: 'var(--eb-text1)', fontSize: 16, outline: 'none',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          />
          {joinError && (
            <div style={{ fontSize: 13, color: '#f87171', padding: '8px 12px', borderRadius: 8, background: 'rgba(220,38,38,0.12)' }}>
              {joinError}
            </div>
          )}
          <button
            onClick={handleJoin}
            disabled={joining || !inviteInput.trim()}
            style={{
              background: 'linear-gradient(135deg,#dc2626,#f59e0b)',
              border: 'none', borderRadius: 12, padding: '14px',
              color: '#fff', fontSize: 15, fontWeight: 600,
              cursor: joining || !inviteInput.trim() ? 'not-allowed' : 'pointer',
              opacity: joining || !inviteInput.trim() ? 0.5 : 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {joining ? (
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            ) : null}
            Dołącz
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mob-panel">
      <div className="mob-header">
        <h1>Serwery</h1>
        <span style={{ fontSize: 12, color: 'var(--eb-text3)' }}>{servers.length}</span>
        <button
          onClick={() => setView('join')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--eb-accent)', padding: 4, display: 'flex', alignItems: 'center' }}
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="mob-scroll">
        {servers.length === 0 ? (
          <div className="mob-empty">
            <Users size={40} />
            <p>Nie jesteś jeszcze<br />na żadnym serwerze</p>
          </div>
        ) : (
          <>
            {servers.map(server => (
              <div
                key={server.id}
                className="mob-row"
                onClick={() => selectServer(server)}
                style={{
                  background: server.id === currentServerId ? 'var(--eb-bg2)' : undefined,
                  borderLeft: server.id === currentServerId ? `3px solid var(--eb-accent)` : '3px solid transparent',
                }}
              >
                <div style={{
                  width: 46, height: 46, borderRadius: server.id === currentServerId ? 10 : 14,
                  background: server.icon_color || 'var(--eb-bg4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, fontWeight: 700, color: '#fff', flexShrink: 0,
                  transition: 'border-radius 0.15s',
                  overflow: 'hidden',
                }}>
                  {server.icon_url ? (
                    <img src={server.icon_url} alt={server.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : getInitials(server.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--eb-text1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {server.name}
                  </div>
                  {server.onlineCount !== undefined && (
                    <div style={{ fontSize: 12, color: 'var(--eb-text3)' }}>
                      <span style={{ color: 'var(--eb-online)' }}>●</span> {server.onlineCount} online
                    </div>
                  )}
                </div>
                <ChevronRight size={16} style={{ color: 'var(--eb-text3)', flexShrink: 0 }} />
              </div>
            ))}
          </>
        )}
        <div style={{ height: 16 }} />
      </div>
    </div>
  )
}
