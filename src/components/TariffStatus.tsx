interface Props {
  status: 'loading' | 'ready' | 'fallback'
  onRetry: () => Promise<void>
}

export default function TariffStatus({ status, onRetry }: Props) {
  if (status === 'ready') return null
  return (
    <div role="status" className="mt-4 text-sm leading-relaxed">
      <p>{status === 'loading' ? 'Consultando tarifas vigentes…' : 'No se pudo verificar el tarifario. Se muestran valores de referencia; confirma el precio en boletería.'}</p>
      {status === 'fallback' && <button type="button" onClick={() => { void onRetry() }} className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Reintentar consulta de tarifas</button>}
    </div>
  )
}
