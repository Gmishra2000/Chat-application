import { useEffect, useState } from 'react'

interface ConnectionDebugProps {
  socket: any
  isConnected: boolean
}

export default function ConnectionDebug({ socket, isConnected }: ConnectionDebugProps) {
  const [debugInfo, setDebugInfo] = useState({
    socketId: '',
    transport: '',
    connected: false,
    errors: [] as string[]
  })

  useEffect(() => {
    if (!socket) return

    const updateDebugInfo = () => {
      setDebugInfo({
        socketId: socket.id || 'Not connected',
        transport: socket.io?.engine?.transport?.name || 'Unknown',
        connected: socket.connected,
        errors: []
      })
    }

    // Initial update
    updateDebugInfo()

    // Listen to events
    socket.on('connect', updateDebugInfo)
    socket.on('disconnect', updateDebugInfo)
    socket.on('connect_error', (error: Error) => {
      setDebugInfo(prev => ({
        ...prev,
        errors: [...prev.errors, error.message]
      }))
    })

    return () => {
      socket.off('connect', updateDebugInfo)
      socket.off('disconnect', updateDebugInfo)
      socket.off('connect_error')
    }
  }, [socket])

  if (process.env.NODE_ENV === 'production') return null

  return (
    <div className="fixed bottom-4 right-4 bg-gray-900 text-white p-3 rounded text-xs max-w-xs z-50">
      <div className="font-bold mb-2">🔧 Socket.IO Debug</div>
      <div>Status: {isConnected ? '🟢 Connected' : '🔴 Disconnected'}</div>
      <div>Socket ID: {debugInfo.socketId}</div>
      <div>Transport: {debugInfo.transport}</div>
      <div>Socket Connected: {debugInfo.connected ? 'Yes' : 'No'}</div>
      {debugInfo.errors.length > 0 && (
        <div className="mt-2">
          <div className="text-red-400">Errors:</div>
          {debugInfo.errors.slice(-3).map((error, i) => (
            <div key={i} className="text-red-300 text-xs">{error}</div>
          ))}
        </div>
      )}
    </div>
  )
}
