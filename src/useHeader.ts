import { onMounted, onUnmounted, ref } from 'vue'

export function useHeader() {
  const hidden = ref(false)
  const phone = matchMedia('(max-width: 600px)')
  const events = new AbortController()
  let previous = 0
  let scrolling = false

  function track() {
    scrolling = true
  }
  function stop() {
    scrolling = false
  }
  function scroll() {
    const y = window.scrollY
    const last = previous
    previous = y
    if (!phone.matches || !scrolling || y === last) return
    const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 48
    hidden.value = y > 68 && y > last && !atBottom
  }
  onMounted(() => {
    const options = { passive: true, signal: events.signal }
    window.addEventListener('touchstart', track, options)
    window.addEventListener('wheel', track, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.defaultPrevented) return
        if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key))
          track()
      },
      options,
    )
    window.addEventListener('scroll', scroll, options)
    window.addEventListener('scrollend', stop, options)
    window.addEventListener('focusin', stop, options)
  })
  onUnmounted(() => events.abort())
  return hidden
}
