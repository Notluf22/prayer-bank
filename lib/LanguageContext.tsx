'use client'
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { en, type TranslationDict } from './translations/en'

export type Language = 'en' | 'ml'

type LanguageContextType = {
  language: Language
  setLanguage: (lang: Language) => void
  t: TranslationDict
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

// Cache dynamically loaded Malayalam bundle in memory
let cachedMl: TranslationDict | null = null

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')
  const [dict, setDict] = useState<TranslationDict>(en)

  const loadLanguage = useCallback(async (lang: Language) => {
    setLanguageState(lang)
    if (lang === 'en') {
      setDict(en)
      return
    }
    if (cachedMl) {
      setDict(cachedMl)
      return
    }
    const mod = await import('./translations/ml')
    cachedMl = mod.ml
    setDict(mod.ml)
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('language') as Language | null
    if (saved === 'ml') {
      loadLanguage('ml')
    }
  }, [loadLanguage])

  const setLanguage = useCallback(
    (lang: Language) => {
      localStorage.setItem('language', lang)
      loadLanguage(lang)
    },
    [loadLanguage]
  )

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: dict }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
