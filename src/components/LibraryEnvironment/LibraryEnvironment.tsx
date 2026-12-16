import type { ReactNode } from 'react'
import './LibraryEnvironment.css'

type LibraryEnvironmentProps = {
  listening: boolean
  children: ReactNode
}

export function LibraryEnvironment({ listening, children }: LibraryEnvironmentProps) {
  return <main className={listening ? 'scene is-listening' : 'scene'}>{children}</main>
}
