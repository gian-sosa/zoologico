import { useEffect, useRef, useState } from 'react'
import type { QuizQuestion } from '../features/animals/animals.data'
import { CheckIcon, XIcon } from './icons'

interface Props {
  questions: QuizQuestion[]
  accentHex: string
}

export default function Quiz({ questions, accentHex }: Props) {
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLParagraphElement>(null)
  const previousStep = useRef({ current, finished })

  useEffect(() => {
    if (previousStep.current.current === current && previousStep.current.finished === finished) return
    previousStep.current = { current, finished }
    const target = finished ? resultRef.current : questionRef.current
    target?.focus({ preventScroll: true })
  }, [current, finished])

  const question = questions[current]

  function handleSelect(index: number) {
    if (selected !== null) return
    setSelected(index)
    if (index === question.correctIndex) setScore((s) => s + 1)
  }

  function handleNext() {
    if (current + 1 < questions.length) {
      setCurrent((c) => c + 1)
      setSelected(null)
    } else {
      setFinished(true)
    }
  }

  function restart() {
    setCurrent(0)
    setSelected(null)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    return (
      <div className="animal-quiz animal-quiz-result rounded-3xl p-6 text-center sm:p-10">
        <p ref={resultRef} tabIndex={-1} className="animal-quiz-score font-heading text-4xl font-bold" style={{ color: accentHex }} role="status" aria-label={`${score} aciertos de ${questions.length} preguntas`}>
          {score}/{questions.length}
        </p>
        <p className="animal-quiz-verdict mt-2 font-heading text-lg font-semibold text-foreground">
          {score === questions.length
            ? '¡Perfecto! Eres un experto del zoológico.'
            : score > questions.length / 2
              ? '¡Muy bien! Ya sabes bastante.'
              : 'Buen intento. ¡Vuelve a la infografía y reinténtalo!'}
        </p>
        <button
          type="button"
          onClick={restart}
          className="animal-quiz-action mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          style={{ backgroundColor: accentHex }}
        >
          Intentar de nuevo
        </button>
      </div>
    )
  }

  return (
    <div className="animal-quiz rounded-3xl p-5 sm:p-10">
      <div className="animal-quiz-meta">
        <span aria-live="polite">
          Pregunta {current + 1} de {questions.length}
        </span>
        <span>Aciertos: {score}</span>
      </div>

      <div className="animal-quiz-progress">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${((current + (selected !== null ? 1 : 0)) / questions.length) * 100}%`, backgroundColor: accentHex }}
        />
      </div>

      <h4 ref={questionRef} tabIndex={-1} className="mt-6 font-heading text-xl font-semibold text-foreground">{question.question}</h4>

      <div role="group" aria-label="Opciones de respuesta" className="animal-quiz-options">
        {question.options.map((option, i) => {
          const chosen = selected === i
          const correct = selected !== null && i === question.correctIndex
          const wrong = chosen && !correct

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(i)}
              disabled={selected !== null}
              className="animal-quiz-option cursor-pointer text-left font-medium transition-colors duration-200 disabled:cursor-default"
              data-answer-state={correct ? 'correct' : wrong ? 'incorrect' : 'unanswered'}
            >
              {option}
              {correct && <CheckIcon className="size-5 shrink-0 text-green-700" />}
              {wrong && <XIcon className="size-5 shrink-0 text-red-500" />}
            </button>
          )
        })}
      </div>

      {selected !== null && (
        <div className="animal-quiz-feedback">
          <p className="sr-only" role="status">{selected === question.correctIndex ? 'Respuesta correcta.' : `Respuesta incorrecta. La respuesta correcta es ${question.options[question.correctIndex]}.`}</p>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {question.explanation}
          </p>
          <button
            type="button"
            onClick={handleNext}
            className="animal-quiz-action shrink-0 cursor-pointer rounded-full px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
            style={{ backgroundColor: accentHex }}
          >
            {current + 1 < questions.length ? 'Siguiente' : 'Ver resultado'}
          </button>
        </div>
      )}
    </div>
  )
}
