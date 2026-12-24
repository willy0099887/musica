import { desktop } from './platform'
let trigger: (Event & { prompt: () => Promise<unknown> }) | undefined
let status = '離線模式未啟用'
const update = () => window.dispatchEvent(new Event('pwa-progress'))
export const offlineStatus = () => status
export const getInstall = () => trigger
export async function install() {
  const event = trigger
  trigger = undefined
  update()
  await event?.prompt()
}
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  trigger = e as typeof trigger
  update()
})
if (!desktop && import.meta.env.PROD && 'serviceWorker' in navigator) {
  status = '正在準備離線內容…'
  window.addEventListener(
    'load',
    async () => {
      try {
        const reg = await navigator.serviceWorker.register('./sw.js', {
          scope: './',
          updateViaCache: 'none',
        })
        function check() {
          status = reg.waiting
            ? '新版已下載，關閉所有音序分頁後重開即可更新。'
            : reg.active
              ? '離線內容已就緒'
              : '正在準備離線內容…'
          update()
        }
        function watch() {
          const worker = reg.installing
          worker?.addEventListener('statechange', () => {
            check()
            if (worker.state === 'redundant' && !reg.active) {
              status = '下載未完成，請連網重新整理。'
              update()
            }
          })
        }
        reg.addEventListener('updatefound', watch)
        watch()
        check()
        await navigator.serviceWorker.ready
        check()
      } catch {
        status = '無法啟用離線模式，請檢查連線與可用空間。'
        update()
      }
    },
    { once: true },
  )
}
