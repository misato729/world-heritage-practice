// Keep the third-party runtime out of the application document and its SPA history.
export default defineNuxtPlugin((app) => {
  if (!import.meta.env.PROD || window.top !== window.self) return
  const router = useRouter()
  app.hook('app:mounted', () => {
    let frame: HTMLIFrameElement | undefined
    watch(() => router.currentRoute.value.path, (path) => {
      const src = measurementFrame(location.origin, path, location.search)
      if (src && frame?.srcdoc === src) return
      frame?.remove()
      frame = undefined
      if (!src) return
      frame = document.createElement('iframe')
      frame.hidden = true
      frame.title = 'アクセス解析'
      frame.referrerPolicy = 'no-referrer'
      frame.srcdoc = src
      document.body.append(frame)
    }, { immediate: true })
  })
})
