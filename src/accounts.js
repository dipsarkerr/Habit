const accountsKey = 'daynote-accounts-v1'
const sessionKey = 'daynote-session-v1'

export function readAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem(accountsKey))
    return Array.isArray(accounts) ? accounts : []
  } catch {
    return []
  }
}

export function writeAccounts(accounts) {
  localStorage.setItem(accountsKey, JSON.stringify(accounts))
}

export function readSession() {
  return readAccounts().find((account) => account.id === localStorage.getItem(sessionKey)) ?? null
}

export function writeSession(id) {
  if (id) localStorage.setItem(sessionKey, id)
  else localStorage.removeItem(sessionKey)
}

export async function passwordHash(password, salt) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256)
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      reject(new Error('Choose an image smaller than 5 MB.'))
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 256
      canvas.height = 256
      const size = Math.min(image.width, image.height)
      canvas.getContext('2d').drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be opened.')) }
    image.src = url
  })
}
