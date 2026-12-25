export const desktop = import.meta.env.MODE === 'desktop'
export const releases = 'https://github.com/willy0099887/musica/releases/latest'
export const website = 'https://willy0099887.github.io/musica/'
export function report(detail: string) {
  window.dispatchEvent(new CustomEvent('musica-message', { detail }))
}

export async function saveAs(blob: Blob, name: string) {
  if (!desktop) {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return
  }
  try {
    const [{ save }, { writeFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ])
    const filename = name
      .split(/[\\/]/)
      .at(-1)!
      .replace(/[<>:"|?*\u0000-\u001f]/g, '_')
    const extension = filename.match(/\.([a-z0-9]+)$/i)?.[1]
    const path = await save({
      title: '音序 MUSICA · 另存新檔',
      defaultPath: filename,
      filters: extension ? [{ name: extension.toUpperCase(), extensions: [extension] }] : undefined,
    })
    if (!path) return
    await writeFile(path, new Uint8Array(await blob.arrayBuffer()))
    report('已儲存檔案。')
  } catch {
    report('無法儲存，請選擇有寫入權限的資料夾。')
  }
}

export function attachDesktopLinks() {
  const handle = (e: MouseEvent) => {
    if (e.defaultPrevented || !(e.target instanceof Element)) return
    const link = e.target.closest('a[href]')
    if (!(link instanceof HTMLAnchorElement)) return
    const url = new URL(link.href)
    if (
      link.hasAttribute('download') ||
      (url.origin === location.origin && url.pathname.endsWith('/credits.txt'))
    ) {
      e.preventDefault()
      if (!['blob:', location.protocol].includes(url.protocol) || url.origin !== location.origin) return
      const name = link.download || 'MUSICA-credits.txt'
      void fetch(url)
        .then((response) => {
          if (!response.ok) throw Error()
          return response.blob()
        })
        .then((blob) => saveAs(blob, name))
        .catch(() => report('檔案讀取失敗，請重新開啟。'))
      return
    }
    if (url.origin !== location.origin) {
      e.preventDefault()
      if (url.protocol === 'https:')
        void import('@tauri-apps/plugin-opener')
          .then(({ openUrl }) => openUrl(url.href))
          .catch(() => report('無法在預設瀏覽器開啟連結。'))
    }
  }
  document.addEventListener('click', handle)
  return () => document.removeEventListener('click', handle)
}
