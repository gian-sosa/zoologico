export const mediaFormats = { 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav' }

export function validAudio(data, type) {
  const valid = type === 'audio/mpeg' ? (data.subarray(0, 3).toString() === 'ID3' || (data[0] === 255 && (data[1] & 224) === 224))
    : type === 'audio/ogg' ? data.subarray(0, 4).toString() === 'OggS'
      : data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WAVE'
  return valid && data.length >= 32
}
