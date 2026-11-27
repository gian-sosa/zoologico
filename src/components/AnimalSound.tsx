import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { PauseIcon, PlayIcon } from './icons'

interface Props {
  src: string
  label: string
  accentHex: string
}

/** Botón reproducir/pausar para el sonido de un animal. Solo se muestra si hay audio. */
export default function AnimalSound({ src, label, accentHex }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState(false)
  const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

  // Al cambiar de animal (o desmontar), detener el audio anterior.
  useEffect(() => {
    setPlaying(false)
    const audio = audioRef.current
    return () => {
      audio?.pause()
    }
  }, [src])

  async function toggle() {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      setError(false)
      try {
        await audio.play()
        setPlaying(true)
      } catch {
        setPlaying(false)
        setError(true)
      }
    }
  }

  return (
    <span
      className={`animal-sound${playing ? ' is-playing' : ''}`}
      style={{ '--sound-accent': accentHex } as CSSProperties}
    >
      <span className="animal-sound-player">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? `Pausar: ${label}` : `Reproducir: ${label}`}
        className="animal-sound-button animal-sound-toggle"
      >
        <span className="animal-sound-play" aria-hidden="true">
          {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
        </span>
      </button>
      <span className="animal-sound-timeline">
        <span className="animal-sound-time">{time(currentTime)}</span>
        <input
          type="range"
          aria-label={`Avance de la guía: ${label}`}
          aria-valuetext={`${time(currentTime)} de ${time(duration)}`}
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 1)}
          disabled={!duration}
          onChange={event=>{
            const audio=audioRef.current
            if(audio) {
              audio.currentTime=Number(event.target.value)
              setCurrentTime(audio.currentTime)
            }
          }}
        />
        <span className="animal-sound-time">{time(duration)}</span>
      </span>
      </span>
      {error&&<span role="status">No se pudo reproducir la guía. Inténtalo nuevamente.</span>}
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={event=>{
          const value=event.currentTarget.duration
          setDuration(Number.isFinite(value)?value:0)
          setCurrentTime(0)
        }}
        onTimeUpdate={event=>setCurrentTime(event.currentTarget.currentTime)}
        onPlay={()=>setPlaying(true)}
        onError={()=>{setPlaying(false);setError(true)}}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
      />
    </span>
  )
}
