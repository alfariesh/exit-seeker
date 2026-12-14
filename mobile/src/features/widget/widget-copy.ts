import { attributionCopy, valueCopy } from '@/lib/copy'

// Words on the home-screen widget (DESIGN.md §6.9). The exit value is an estimate and says so (DESIGN.md §8).
export const widgetCopy = {
  brand: 'EXIT',
  exitValue: 'Estimated exit value',
  paperValue: valueCopy.paperValue,
  paperShort: (usd: string) => `Paper ${usd}`,
  updated: (time: string) => `Updated ${time}`,
  weakest: 'Weakest exit',
  exitOfPaper: (exit: string, paper: string) => `${exit} of ${paper}`,
  estimated: valueCopy.estimated,
  attribution: attributionCopy.label,
  noneTitle: 'See what your tokens are worth if you sell now',
  noneBody: 'Open Exit to load your exit value.',
  emptyTitle: 'No tokens in this wallet',
  emptyBody: 'Exit shows tokens with a market price.',
  a11yValues: (exit: string, paper: string, gap: string | null, updated: string) =>
    `${['Exit', `Estimated exit value ${exit}`, `Paper value ${paper}`, gap, updated].filter(Boolean).join('. ')}.`,
  a11yWeakest: (symbol: string, grade: string) => `Weakest exit: ${symbol}, ${grade}. Opens the token.`,
}
