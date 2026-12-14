import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

// Input: title, close handler, optional extra class and content | Action: opens a native modal with focus restore | Output: dialog element
export function Dialog({ title, close, children, className }: { title: string; close: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement
    dialog.showModal()
    heading.current?.focus()
    return () => {
      dialog.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return <dialog className={`dialog panel${className ? ` ${className}` : ''}`} ref={ref} aria-labelledby="dialog-title" onCancel={(event) => {
    event.preventDefault()
    close()
  }}>
    <h2 id="dialog-title" tabIndex={-1} ref={heading}>{title}</h2>
    {children}
  </dialog>
}
