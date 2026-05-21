export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline'

export interface User {
  id: string
  username: string
  displayName: string
  avatar?: string
  avatarColor?: string
  status: UserStatus
  customStatus?: string
  discriminator: string
}

export type ChannelType = 'text' | 'voice' | 'announcement' | 'forum' | 'stage'

export interface Channel {
  id: string
  serverId: string
  type: ChannelType
  name: string
  topic?: string
  position: number
  categoryId?: string
  bitrate?: number
  userLimit?: number
  unreadCount?: number
  mentionCount?: number
  lastMessageId?: string
}

export type MessageType = 'DEFAULT' | 'SYSTEM' | 'BOT_EMBED' | 'POLL' | 'POLL_RESULT'

export interface Attachment {
  id: string
  filename: string
  url: string
  contentType: string
  size: number
  width?: number | null
  height?: number | null
}

export interface PollOption {
  id: string
  text: string
  votes: number
}

export interface Poll {
  id: string
  question: string
  multiChoice?: boolean
  expiresAt?: string | null
  closed?: boolean
  totalVotes: number
  userVotedOptionId?: string | null
  options: PollOption[]
}

export interface Reaction {
  emoji: string
  count: number
  userReacted: boolean
}

export interface Message {
  id: string
  channelId: string
  serverId: string
  author: User
  content: string
  type: MessageType
  attachments?: Attachment[]
  reactions?: Reaction[]
  pinned?: boolean
  editedAt?: string
  replyTo?: { id: string; content: string; authorName: string } | null
  createdAt: string
  poll?: Poll | null
  pending?: boolean
  failed?: boolean
}

export interface TypingIndicator {
  userId: string
  username: string
  channelId: string
  expiresAt: number
}

export interface VoiceState {
  channelId: string | null
  serverId: string | null
  connected: boolean
  muted: boolean
  deafened: boolean
}
