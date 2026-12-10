import { useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, InputHTMLAttributes } from 'react'

// IBAN in Vierergruppen anzeigen: DE89 3704 0044 0532 0130 00
export function formatIban(value: string | null | undefined): string {
  if (!value) return ''
  const clean = value.replace(/\s/g, '').toUpperCase()
  return clean.replace(/(.{4})/g, '$1 ').trim()
}

// Stelle im formatierten Text, vor der genau `count` Zeichen ohne Leerzeichen stehen
function caretAfter(formatted: string, count: number): number {
  if (count <= 0) return 0
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] !== ' ') {
      seen++
      if (seen === count) return i + 1
    }
  }
  return formatted.length
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  /** IBAN ohne Leerzeichen */
  value: string | null | undefined
  /** bekommt die IBAN ohne Leerzeichen, in Großbuchstaben */
  onChange: (iban: string) => void
}

/**
 * Eingabefeld für eine IBAN, das beim Tippen in Vierergruppen formatiert und den
 * Cursor dabei an seiner Stelle lässt. Ein einfaches `value={formatIban(x)}` setzt den
 * Cursor bei jedem Zeichen ans Ende, weil sich der Text im Feld durch die Leerzeichen
 * ändert; dann lässt sich mitten in der IBAN nichts korrigieren.
 */
export function IbanInput({ value, onChange, ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  // Zahl der IBAN-Zeichen vor dem Cursor nach der letzten Eingabe
  const pendingCaret = useRef<number | null>(null)
  // Neu zeichnen auch dann, wenn sich die IBAN nicht geändert hat (z. B. Leerzeichen getippt)
  const [, setRenderTick] = useState(0)
  const clean = (value || '').replace(/\s/g, '').toUpperCase()
  const formatted = formatIban(clean)

  useLayoutEffect(() => {
    const input = ref.current
    if (pendingCaret.current === null || !input) return
    const pos = caretAfter(formatted, pendingCaret.current)
    pendingCaret.current = null
    if (document.activeElement === input) input.setSelectionRange(pos, pos)
  })

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const caret = e.target.selectionStart ?? raw.length
    let next = raw.replace(/\s/g, '').toUpperCase()
    let before = raw.slice(0, caret).replace(/\s/g, '').length

    // Nur ein Leerzeichen gelöscht: das Zeichen daneben löschen, sonst passiert nichts
    if (next === clean && raw.length < formatted.length) {
      const inputType = (e.nativeEvent as InputEvent).inputType
      if (inputType === 'deleteContentBackward' && before > 0) {
        next = next.slice(0, before - 1) + next.slice(before)
        before -= 1
      } else if (inputType === 'deleteContentForward') {
        next = next.slice(0, before) + next.slice(before + 1)
      }
    }

    pendingCaret.current = before
    setRenderTick(t => t + 1)
    onChange(next)
  }

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      value={formatted}
      onChange={handleChange}
    />
  )
}
