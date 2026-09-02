import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { currentMonthISO } from '../lib/date'

interface CompetenceContextValue {
  competenceMonth: string // sempre 'YYYY-MM-01'
  label: string // ex: "Setembro 2026"
  goToPreviousMonth: () => void
  goToNextMonth: () => void
  goToCurrentMonth: () => void
}

const MONTH_LABELS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

function shiftMonth(iso: string, delta: number): string {
  const [year, month] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-01`
}

function labelFor(iso: string): string {
  const [year, month] = iso.split('-').map(Number)
  return `${MONTH_LABELS[month - 1]} ${year}`
}

const CompetenceContext = createContext<CompetenceContextValue | undefined>(undefined)

export function CompetenceProvider({ children }: { children: ReactNode }) {
  const [competenceMonth, setCompetenceMonth] = useState(currentMonthISO())

  const value = useMemo<CompetenceContextValue>(
    () => ({
      competenceMonth,
      label: labelFor(competenceMonth),
      goToPreviousMonth: () => setCompetenceMonth((m) => shiftMonth(m, -1)),
      goToNextMonth: () => setCompetenceMonth((m) => shiftMonth(m, 1)),
      goToCurrentMonth: () => setCompetenceMonth(currentMonthISO()),
    }),
    [competenceMonth],
  )

  return <CompetenceContext.Provider value={value}>{children}</CompetenceContext.Provider>
}

export function useCompetence(): CompetenceContextValue {
  const ctx = useContext(CompetenceContext)
  if (!ctx) throw new Error('useCompetence deve ser usado dentro de <CompetenceProvider>')
  return ctx
}
