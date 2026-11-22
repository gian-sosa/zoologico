import { useState } from 'react'
import { team } from '../application/useTeam'

export default function TeamPhoto({ path, name }: { path: string; name: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? (
    <div className="team-photo team-photo--missing">
      <svg
        className="mb-2 size-10 text-muted-foreground/40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5" />
      </svg>
      <span>Fotografía no disponible</span>
    </div>
  ) : (
    <img
      className="team-photo"
      src={team.photoUrl(path)}
      alt={`Retrato de ${name}`}
      loading="lazy"
      width={600}
      height={700}
      onError={() => setFailed(true)}
    />
  )
}
