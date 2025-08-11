import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'

interface Message {
  id: string
  content: string
  username: string
  userId: string
  conversationId: string
  timestamp: Date
  deliveryStatus?: 'sent' | 'delivered' | 'read'
}

interface User {
  id: string
  username: string
  isOnline: boolean
}

interface UseSocketReturn {
  socket: Socket | null
  isConnected: boolean
  joinConversation: (conversationId: string) => void
  leaveConversation: (conversationId: string) => void
  sendMessage: (data: {
    conversationId: string
    content: string
    messageId: string
  }) => void
  markMessagesAsRead: (conversationId: string, messageIds: string[]) => void
  setTyping: (conversationId: string, isTyping: boolean) => void
}

interface SocketEvents {
  onNewMessage?: (message: Message) => void
  onMessageDelivered?: (data: { messageId: string, conversationId: string }) => void
  onMessagesRead?: (data: { messageIds: string[], conversationId: string, readBy: string }) => void
  onUserOnline?: (user: Pick<User, 'id' | 'username'>) => void
  onUserOffline?: (user: Pick<User, 'id' | 'username'>) => void
  onUserTyping?: (data: { userId: string, username: string, isTyping: boolean, conversationId: string }) => void
  onMessageError?: (data: { messageId: string, error: string }) => void
}

export const useSocket = (
  userId: string | null,
  username: string | null,
  events: SocketEvents = {}
): UseSocketReturn => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const eventsRef = useRef(events)

  // Update events ref when events change
  useEffect(() => {
    eventsRef.current = events
  }, [events])

  // Initialize Socket.IO connection
  useEffect(() => {
    if (!userId || !username) return

    console.log('🔌 Connecting to Socket.IO server...', { userId, username })

    // Determine server URL (works with both localhost and ngrok)
    const serverUrl = typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:3000'

    console.log('🔗 Connecting to:', serverUrl)

    // Create socket connection with improved configuration
    const socketInstance = io(serverUrl, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      timeout: 20000, // 20 seconds timeout
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      forceNew: false
    })

    socketInstance.on('connect', () => {
      console.log('✅ Connected to Socket.IO server:', socketInstance.id)
      setIsConnected(true)

      // Join as user
      socketInstance.emit('join-user', { userId, username })
    })

    socketInstance.on('connect_error', (error) => {
      console.error('❌ Socket.IO connection error:', error)
      setIsConnected(false)
    })

    socketInstance.on('reconnect', (attemptNumber) => {
      console.log('🔄 Reconnected to server after', attemptNumber, 'attempts')
      setIsConnected(true)
    })

    socketInstance.on('reconnect_attempt', (attemptNumber) => {
      console.log('🔄 Reconnection attempt:', attemptNumber)
    })

    socketInstance.on('reconnect_error', (error) => {
      console.error('❌ Reconnection error:', error)
    })

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Disconnected from Socket.IO server:', reason)
      setIsConnected(false)
    })

    // Set up event listeners
    socketInstance.on('new-message', (message) => {
      console.log('📨 Received new message:', message)
      eventsRef.current.onNewMessage?.(message)
    })

    socketInstance.on('message-delivered', (data) => {
      console.log('✅ Message delivered:', data)
      eventsRef.current.onMessageDelivered?.(data)
    })

    socketInstance.on('messages-read', (data) => {
      console.log('👁️ Messages read:', data)
      eventsRef.current.onMessagesRead?.(data)
    })

    socketInstance.on('user-online', (user) => {
      console.log('👋 User came online:', user)
      eventsRef.current.onUserOnline?.(user)
    })

    socketInstance.on('user-offline', (user) => {
      console.log('👋 User went offline:', user)
      eventsRef.current.onUserOffline?.(user)
    })

    socketInstance.on('user-typing', (data) => {
      console.log('⌨️ User typing:', data)
      eventsRef.current.onUserTyping?.(data)
    })

    socketInstance.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error)
    })

    setSocket(socketInstance)

    // Cleanup on unmount
    return () => {
      console.log('🧹 Cleaning up socket connection')
      socketInstance.disconnect()
    }
  }, [userId, username])

  const joinConversation = (conversationId: string) => {
    console.log('📝 Joining conversation:', conversationId)
    socket?.emit('join-conversation', conversationId)
  }

  const leaveConversation = (conversationId: string) => {
    console.log('📝 Leaving conversation:', conversationId)
    socket?.emit('leave-conversation', conversationId)
  }

  const sendMessage = (data: {
    conversationId: string
    content: string
    messageId: string
  }) => {
    console.log('� Sending message via Socket.IO:', data)
    socket?.emit('send-message', {
      ...data,
      timestamp: new Date().toISOString(),
    })
  }

  const markMessagesAsRead = (conversationId: string, messageIds: string[]) => {
    console.log('�️ Marking messages as read:', conversationId, messageIds)
    socket?.emit('mark-read', { conversationId, messageIds })
  }

  const setTyping = (conversationId: string, isTyping: boolean) => {
    console.log('⌨️ Setting typing status:', conversationId, isTyping)
    socket?.emit('typing', { conversationId, isTyping })
  }

  return {
    socket,
    isConnected,
    joinConversation,
    leaveConversation,
    sendMessage,
    markMessagesAsRead,
    setTyping,
  }
}
