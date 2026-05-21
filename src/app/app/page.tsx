'use client'
import { AuthProvider } from '@/components/AuthProvider'
import { MobileLayout } from '@/components/MobileLayout'

export default function AppPage() {
  return (
    <AuthProvider>
      <MobileLayout />
    </AuthProvider>
  )
}
