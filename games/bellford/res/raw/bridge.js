// Only the bundled main frame receives the native end of this channel.
;(() => {
  let socket, queued, timeout
  function send(request) {
    if (socket) return socket.postMessage(JSON.stringify(request))
    queued = request
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      queued = null
      window.bellfordFileResult('error', '文件选择器连接失败，请重新打开游戏。')
    }, 3000)
  }
  Object.defineProperty(window, 'BellfordAndroid', {
    value: Object.freeze({
      exportSave: (name, json) => send(['export', name, json]),
      importSave: () => send(['import']),
      pulse: () => socket?.postMessage('pulse'),
    }),
  })
  window.addEventListener('message', (event) => {
    if (socket || event.data !== 'bellford:files' || !event.ports[0]) return
    clearTimeout(timeout)
    socket = event.ports[0]
    socket.onmessage = (result) => window.bellfordFileResult(...JSON.parse(result.data))
    if (queued) send(queued)
    queued = null
  })
  window.addEventListener('resize', () => {
    const input = document.activeElement
    if (input && input.id === 'heroName') input.scrollIntoView({ block: 'center' })
  })
})()
