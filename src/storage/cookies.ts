export function getCookie (name: string): string | null {
  const encoded = `${encodeURIComponent(name)}=`
  const part = document.cookie.split('; ').find(value => value.startsWith(encoded))
  return part ? decodeURIComponent(part.slice(encoded.length)) : null
}

export function setPermanentCookie (name: string, value: string): void {
  const expires = new Date('Fri, 31 Dec 9999 23:59:59 GMT').toUTCString()
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
}
