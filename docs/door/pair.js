// Offline, two-window transport. No game state, discovery, storage or replay.
(() => {
  'use strict'
  const prefix = '#door-pair='
  const handshake = 'door-pair/1'
  const timeout = 10000
  const isGuest = () => location.hash.startsWith(prefix)
  let active = null

  // Also reject values JSON would silently drop or replace.
  function encode(obj) {
    if (!obj || typeof obj !== 'object') return null
    try {
      const json = JSON.stringify(obj, (_, value) => {
        if (value == null && value !== undefined) return value
        if (typeof value === 'number' && !Number.isFinite(value)) throw TypeError()
        if (!['string','number','object','boolean'].includes(typeof value)) throw TypeError()
        return value
      })
      return json && (json[0]==='{' || json[0]==='[') ? json : null
    } catch { return null }
  }

  function connect(hosting, onMessage, onStatus) {
    if (active) return active
    let peer, key, port, timer, watch
    let phase = 'waiting'
    const connection = {
      send(obj) {
        if (phase !== 'ready') return false
        const json = encode(obj)
        if (json === null) return false
        try {
          if (peer.closed) { finish('gone'); return false }
          port.postMessage({ data: json })
          return true
        } catch { finish('gone'); return false }
      },
      close() { finish() }
    }
    active = connection

    function status(value) {
      if (typeof onStatus === 'function') onStatus(value)
    }
    function finish(reason, departing=false) {
      if (phase === 'ended') return
      phase = 'ended'
      clearTimeout(timer)
      clearInterval(watch)
      window.removeEventListener('message', receivePort)
      window.removeEventListener('pagehide', leave)
      if (port) {
        try { port.postMessage({ end:true }) } catch {}
        port.close()
      }
      if (hosting && peer && !departing) {
        try { if (!peer.closed) peer.close() } catch {}
      }
      active = null
      if (reason) queueMicrotask(() => status(reason))
    }
    function leave() { finish() }

    function attach(channel) {
      port = channel
      port.onmessageerror = () => finish('gone')
      port.onmessage = event => {
        const msg = event.data
        if (phase === 'ended' || !msg) return
        if (msg.end) return finish('gone', true)
        if (phase === 'waiting') {
          if (msg.hello !== (hosting ? 'joined' : 'accepted')) return
          if (!hosting) port.postMessage({ hello:'joined' })
          clearTimeout(timer)
          phase = 'ready'
          // MessagePort events are asynchronous. The acknowledgement precedes
          // anything sent by the guest's ready callback on this same FIFO.
          status('ready')
          return
        }
        if (typeof msg.data === 'string') onMessage(JSON.parse(msg.data))
      }
    }
    function samePage(win) {
      if (location.protocol === 'file:') return true
      try {
        return win.location.origin === location.origin &&
          win.location.pathname === location.pathname && win.location.search === location.search
      } catch { return false }
    }
    function receivePort(event) {
      if (phase !== 'waiting' || port || event.source !== peer || !samePage(peer) ||
          event.origin !== (location.protocol === 'file:' ? 'null' : location.origin) ||
          event.data?.type !== handshake ||
          event.data.key !== key || event.ports.length !== 1) return
      window.removeEventListener('message', receivePort)
      attach(event.ports[0])
      port.postMessage({ hello:'accepted' })
    }

    try {
      if (hosting) {
        if (isGuest()) throw Error()
        key = Array.from(crypto.getRandomValues(new Uint8Array(16)),
          x => x.toString(16).padStart(2,'0')).join('')
        const url = new URL(location.href)
        url.hash = prefix + key
        window.addEventListener('message', receivePort)
        peer = window.open(url.href, '_blank', 'popup=yes,width=980,height=760')
        if (!peer) { finish('blocked'); return connection }
      } else {
        if (!isGuest()) throw Error()
        key = location.hash.slice(prefix.length)
        peer = window.opener
        if (!/^[0-9a-f]{32}$/.test(key) || !peer || peer.closed || !samePage(peer)) throw Error()
        const channel = new MessageChannel()
        attach(channel.port1)
        // file: has an opaque postMessage origin. Only the one-time port offer
        // uses wildcard delivery to the opener. Payloads use the port alone.
        peer.postMessage({type:handshake,key},location.protocol === 'file:' ? '*' : location.origin,[channel.port2])
      }
      window.addEventListener('pagehide', leave)
      timer = setTimeout(() => finish('gone'), timeout)
      watch = setInterval(() => { if (peer.closed) finish('gone') }, 400)
    } catch { finish(hosting ? 'blocked' : 'gone') }
    return connection
  }
  window.DoorPair = Object.freeze({
    isGuest,
    host: (onMessage,onStatus) => connect(true,onMessage,onStatus),
    join: (onMessage,onStatus) => connect(false,onMessage,onStatus)
  })
})()
