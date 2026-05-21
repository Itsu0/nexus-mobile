'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import TextareaAutosize from 'react-textarea-autosize'
import { useStore, type RealChannel } from '@/lib/store'
import { useSocket } from '@/hooks/useSocket'
import { BASE } from '@/lib/api'
import { Hash, Volume2, Megaphone, Send, ArrowLeft, Image as ImageIcon, X } from 'lucide-react'
import type { Message } from '@/types'
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'
import { pl } from 'date-fns/locale'

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function UserAvatar({ name, color, url, size = 34 }: { name: string; color: string; url?: string; size?: number }) {
  if (url) return <img src={url} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.35, fontWeight: 700, color: '#fff', flexShrink: 0,
    }}>
      {getInitials(name)}
    </div>
  )
}

function formatMsgTime(date: string) {
  const d = new Date(date)
  if (isToday(d))     return format(d, 'HH:mm')
  if (isYesterday(d)) return `wczoraj ${format(d, 'HH:mm')}`
  return format(d, 'd MMM HH:mm', { locale: pl })
}

function channelIcon(type: RealChannel['type']) {
  if (type === 'voice')        return <Volume2 size={14} />
  if (type === 'announcement') return <Megaphone size={14} />
  return <Hash size={14} />
}

interface ChatViewProps {
  channel: RealChannel
  onBack: () => void
}

function ChatView({ channel, onBack }: ChatViewProps) {
  const { messages, token, currentUser, addMessage, typing } = useStore()
  const { sendMessage, startTyping, stopTyping } = useSocket()
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef   = useRef<HTMLDivElement>(null)
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const msgs = messages[channel.id] ?? []
  const typingUsers = (typing[channel.id] ?? []).filter(t => t.expiresAt > Date.now())

  useEffect(() => {
    if (!token) return
    fetch(`${BASE}/api/channels/${channel.id}/messages?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        const raw = Array.isArray(data.messages) ? data.messages : []
        const mapped: Message[] = raw.map((m: any) => ({
          id:        m.id,
          channelId: m.channel_id ?? m.channelId ?? channel.id,
          serverId:  m.server_id  ?? m.serverId  ?? channel.server_id,
          type:      m.type ?? 'DEFAULT',
          content:   m.content ?? '',
          createdAt: m.created_at ?? m.createdAt,
          editedAt:  m.edited_at ?? undefined,
          pinned:    !!m.pinned,
          author: {
            id:            m.author_id,
            username:      m.author_username ?? '',
            displayName:   m.author_display_name ?? m.author_username ?? '',
            avatarColor:   m.author_avatar_color ?? '#64748b',
            avatar:        m.author_avatar_url ?? undefined,
            status:        'online' as any,
            discriminator: '0000',
          },
          reactions:   (m.reactions ?? []).map((r: any) => ({ emoji: r.emoji, count: Number(r.count), userReacted: !!r.user_reacted })),
          attachments: (m.attachments ?? []).map((a: any) => ({
            id: a.id, filename: a.filename, url: a.url,
            contentType: a.content_type ?? a.contentType ?? '',
            size: a.size, width: a.width ?? null, height: a.height ?? null,
          })),
          poll:    m.poll ?? null,
          replyTo: m.reply_to ?? null,
        }))
        useStore.getState().setMessages(channel.id, mapped)
      })
      .catch(() => {})
  }, [channel.id, token])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs.length])

  function handleSend() {
    const t = text.trim()
    if (!t || !currentUser) return
    const nonce = `nonce-${Date.now()}`
    addMessage(channel.id, {
      id: nonce, channelId: channel.id, serverId: channel.server_id,
      type: 'DEFAULT', content: t,
      createdAt: new Date().toISOString(),
      author: {
        id: currentUser.id, username: currentUser.username,
        displayName: currentUser.display_name,
        avatarColor: currentUser.avatar_color,
        avatar: currentUser.avatar_url ?? undefined,
        status: 'online' as any, discriminator: '0000',
      },
      replyTo: replyTo ? { id: replyTo.id, content: replyTo.content, authorName: replyTo.author.displayName } : null,
    })
    sendMessage(channel.id, channel.server_id, t, nonce, replyTo?.id)
    setText('')
    setReplyTo(null)
    stopTyping(channel.id)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleTextChange(val: string) {
    setText(val)
    if (!val.trim()) { stopTyping(channel.id); return }
    startTyping(channel.id)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => stopTyping(channel.id), 4000)
  }

  let lastAuthorId = ''
  let lastDate = ''

  return (
    <div className="mob-panel">
      <div className="mob-header">
        <button className="mob-back-btn" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span style={{ color: 'var(--eb-text3)' }}>{channelIcon(channel.type)}</span>
        <h1>{channel.name}</h1>
      </div>

      <div className="mob-messages" ref={listRef}>
        {msgs.map((msg, i) => {
          const isContinued = msg.author.id === lastAuthorId && !msg.replyTo
          const dateStr = msg.createdAt ? msg.createdAt.slice(0, 10) : ''
          const showDate = dateStr !== lastDate
          lastAuthorId = msg.author.id
          lastDate = dateStr

          return (
            <div key={msg.id}>
              {showDate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', margin: '4px 0' }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--eb-border)' }} />
                  <span style={{ fontSize: 11, color: 'var(--eb-text3)', whiteSpace: 'nowrap' }}>
                    {isToday(new Date(dateStr)) ? 'Dzisiaj' : isYesterday(new Date(dateStr)) ? 'Wczoraj' : format(new Date(dateStr), 'd MMMM yyyy', { locale: pl })}
                  </span>
                  <div style={{ flex: 1, height: 1, background: 'var(--eb-border)' }} />
                </div>
              )}
              {msg.replyTo && (
                <div style={{ paddingLeft: 56, paddingRight: 12, marginBottom: -2, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 1, height: 12, background: 'var(--eb-text3)', borderRadius: 1 }} />
                  <span style={{ fontSize: 11, color: 'var(--eb-text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    ↩ {msg.replyTo.authorName}: {msg.replyTo.content}
                  </span>
                </div>
              )}
              <div
                className={`mob-msg${isContinued && !msg.replyTo ? ' mob-msg-continued' : ''}`}
                onContextMenu={e => { e.preventDefault(); setReplyTo(msg) }}
                style={{ marginTop: isContinued && !showDate && !msg.replyTo ? 0 : 4 }}
              >
                {!isContinued || msg.replyTo ? (
                  <UserAvatar name={msg.author.displayName} color={msg.author.avatarColor ?? '#64748b'} url={msg.author.avatar} />
                ) : (
                  <div style={{ width: 34, flexShrink: 0 }} />
                )}
                <div className="mob-msg-body">
                  {(!isContinued || msg.replyTo) && (
                    <div className="mob-msg-meta">
                      <span className="mob-msg-author">{msg.author.displayName}</span>
                      <span className="mob-msg-time">{formatMsgTime(msg.createdAt)}</span>
                      {msg.editedAt && <span style={{ fontSize: 10, color: 'var(--eb-text3)' }}>(edytowano)</span>}
                    </div>
                  )}
                  <div className="mob-msg-content" style={{ opacity: msg.pending ? 0.6 : 1 }}>
                    {msg.content}
                  </div>
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div style={{ marginTop: 6 }}>
                      {msg.attachments.map(a => (
                        a.contentType.startsWith('image/') ? (
                          <div key={a.id} className="mob-attachment-preview">
                            <img src={a.url} alt={a.filename} />
                          </div>
                        ) : (
                          <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '6px 10px', borderRadius: 8,
                            background: 'var(--eb-bg3)', color: 'var(--eb-voice)',
                            fontSize: 12, textDecoration: 'none',
                          }}>
                            <ImageIcon size={12} />
                            {a.filename}
                          </a>
                        )
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <div className="mob-typing">
        {typingUsers.length > 0 && (
          typingUsers.length === 1
            ? `${typingUsers[0].username} pisze...`
            : `${typingUsers.map(t => t.username).join(', ')} piszą...`
        )}
      </div>

      {replyTo && (
        <div className="mob-reply-bar">
          <div className="mob-reply-content">↩ {replyTo.author.displayName}: {replyTo.content}</div>
          <button onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--eb-text3)', padding: 0 }}>
            <X size={14} />
          </button>
        </div>
      )}

      <div className="mob-input-bar">
        <div className="mob-input-wrap">
          <TextareaAutosize
            value={text}
            onChange={e => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Wiadomość #${channel.name}`}
            minRows={1}
            maxRows={5}
          />
          <button
            className="mob-send-btn"
            onClick={handleSend}
            disabled={!text.trim()}
          >
            <Send size={14} color="#fff" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function ChannelsTab() {
  const { servers, currentServerId, channels, currentChannelId, setCurrentServer, setCurrentChannel, setChannels, setMembers, token } = useStore()
  const [activeChannel, setActiveChannel] = useState<RealChannel | null>(null)

  const currentServer = servers.find(s => s.id === currentServerId)
  const serverChannels = currentServerId ? (channels[currentServerId] ?? []) : []

  const textChannels  = serverChannels.filter(c => c.type === 'text' || c.type === 'announcement')
  const voiceChannels = serverChannels.filter(c => c.type === 'voice')

  async function handleServerSelect(serverId: string) {
    if (serverId === currentServerId) return
    setCurrentServer(serverId)
    if (!token) return
    try {
      const res = await fetch(`${BASE}/api/servers/${serverId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setChannels(serverId, data.channels ?? [])
      setMembers(serverId, data.members ?? [])
    } catch {}
  }

  function openChannel(ch: RealChannel) {
    setCurrentChannel(ch.id)
    setActiveChannel(ch)
  }

  if (activeChannel) {
    return <ChatView channel={activeChannel} onBack={() => setActiveChannel(null)} />
  }

  return (
    <div className="mob-panel">
      {servers.length > 1 && (
        <div style={{
          overflowX: 'auto', display: 'flex', gap: 8,
          padding: '10px 12px',
          background: 'var(--eb-bg1)', borderBottom: '1px solid var(--eb-border)',
          flexShrink: 0,
        }}>
          {servers.map(s => (
            <button
              key={s.id}
              onClick={() => handleServerSelect(s.id)}
              style={{
                flexShrink: 0,
                width: 36, height: 36, borderRadius: s.id === currentServerId ? 10 : 12,
                background: s.icon_color || 'var(--eb-bg4)',
                border: s.id === currentServerId ? '2px solid var(--eb-accent)' : '2px solid transparent',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, color: '#fff',
                transition: 'border-radius 0.15s',
                overflow: 'hidden',
                padding: 0,
              }}
            >
              {s.icon_url ? (
                <img src={s.icon_url} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : s.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
            </button>
          ))}
        </div>
      )}

      <div className="mob-header" style={{ height: 'auto', minHeight: 52, paddingTop: 8, paddingBottom: 8 }}>
        <h1>{currentServer?.name ?? 'Kanały'}</h1>
      </div>

      <div className="mob-scroll">
        {!currentServerId ? (
          <div className="mob-empty">
            <Hash size={36} />
            <p>Wybierz serwer<br />w zakładce Serwery</p>
          </div>
        ) : serverChannels.length === 0 ? (
          <div className="mob-empty">
            <Hash size={36} />
            <p>Brak kanałów</p>
          </div>
        ) : (
          <>
            {textChannels.length > 0 && (
              <>
                <div className="mob-category">Tekst</div>
                {textChannels.map(ch => (
                  <div
                    key={ch.id}
                    className={`mob-channel-row${ch.id === currentChannelId ? ' active' : ''}`}
                    onClick={() => openChannel(ch)}
                  >
                    <span style={{ color: 'var(--eb-text3)', flexShrink: 0 }}>{channelIcon(ch.type)}</span>
                    <span className="mob-channel-name">{ch.name}</span>
                  </div>
                ))}
              </>
            )}
            {voiceChannels.length > 0 && (
              <>
                <div className="mob-category">Głos</div>
                {voiceChannels.map(ch => (
                  <div
                    key={ch.id}
                    className={`mob-channel-row${ch.id === currentChannelId ? ' active' : ''}`}
                    onClick={() => openChannel(ch)}
                  >
                    <span style={{ color: 'var(--eb-text3)', flexShrink: 0 }}><Volume2 size={14} /></span>
                    <span className="mob-channel-name">{ch.name}</span>
                  </div>
                ))}
              </>
            )}
          </>
        )}
        <div style={{ height: 16 }} />
      </div>
    </div>
  )
}
