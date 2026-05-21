'use client'
import { useStore } from '@/lib/store'
import { ServersTab } from './tabs/ServersTab'
import { ChannelsTab } from './tabs/ChannelsTab'
import { ProfileTab } from './tabs/ProfileTab'
import { Users, Hash, User } from 'lucide-react'

export function MobileLayout() {
  const { activeTab, setActiveTab } = useStore()

  const tabs = [
    { id: 'servers'  as const, label: 'Serwery',  icon: (active: boolean) => <Users  size={22} strokeWidth={active ? 2.5 : 1.8} /> },
    { id: 'channels' as const, label: 'Kanały',   icon: (active: boolean) => <Hash   size={22} strokeWidth={active ? 2.5 : 1.8} /> },
    { id: 'profile'  as const, label: 'Profil',   icon: (active: boolean) => <User   size={22} strokeWidth={active ? 2.5 : 1.8} /> },
  ]

  return (
    <div className="mob-screen">
      <div className="mob-content">
        {activeTab === 'servers'  && <ServersTab />}
        {activeTab === 'channels' && <ChannelsTab />}
        {activeTab === 'profile'  && <ProfileTab />}
      </div>

      <nav className="mob-nav">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`mob-nav-item${activeTab === tab.id ? ' active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon(activeTab === tab.id)}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
