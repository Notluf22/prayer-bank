'use client'
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { UserProfile } from '@/lib/types'

type UserProfileContextType = {
  userId: string
  profile: UserProfile | null
  adjustCredits: (delta: number) => void
  setCreditsValue: (credits: number) => void
  updateProfileLocal: (patch: Partial<UserProfile>) => void
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(undefined)

export function UserProfileProvider({
  userId,
  initialProfile,
  children,
}: {
  userId: string
  initialProfile: UserProfile | null
  children: React.ReactNode
}) {
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile)

  useEffect(() => {
    setProfile(initialProfile)
  }, [initialProfile])

  const adjustCredits = useCallback((delta: number) => {
    setProfile((prev) =>
      prev ? { ...prev, credits: Number(((prev.credits ?? 0) + delta).toFixed(2)) } : prev
    )
  }, [])

  const setCreditsValue = useCallback((credits: number) => {
    setProfile((prev) => (prev ? { ...prev, credits } : prev))
  }, [])

  const updateProfileLocal = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...patch } : prev))
  }, [])

  return (
    <UserProfileContext.Provider
      value={{ userId, profile, adjustCredits, setCreditsValue, updateProfileLocal }}
    >
      {children}
    </UserProfileContext.Provider>
  )
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext)
  if (!ctx) {
    throw new Error('useUserProfile must be used within a UserProfileProvider')
  }
  return ctx
}
