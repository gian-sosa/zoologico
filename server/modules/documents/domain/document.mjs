export const MAX_DOCUMENT_BYTES = 3 * 1024 * 1024
export const DOCUMENT_TYPES = ['Solicitud', 'Oficio', 'Carta', 'Informe', 'Otro documento']

export function documentValues(details) {
  const limits = { name: [2, 150], institution: [0, 250], email: [3, 254], phone: [0, 40], document_number: [0, 80], subject: [5, 200], message: [20, 4000] }
  const values = {}
  for (const [key, [min, max]] of Object.entries(limits)) {
    if (typeof details[key] !== 'string') throw new Error('Faltan datos del documento.')
    const value = details[key].trim()
    if (value.length < min || value.length > max || value.includes('\0')) throw new Error('Revisa la longitud y el contenido de los campos.')
    values[key] = value
  }
  if (!DOCUMENT_TYPES.includes(details.document_type) || details.consent !== true || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) throw new Error('Revisa el tipo, el correo y la autorización de tratamiento de datos.')
  return values
}

// Reconocimiento de formato, no antivirus ni garantía de seguridad del PDF.
export function recognizablePdf(bytes) {
  return bytes.subarray(0, 5).toString() === '%PDF-' && bytes.subarray(-2048).includes(Buffer.from('%%EOF'))
}
