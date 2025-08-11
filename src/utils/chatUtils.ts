// Utility functions for chat functionality

export interface User {
  id: string
  username: string
  avatar?: string
  isOnline: boolean
  status?: string
}

export interface Conversation {
  id: string
  name?: string
  isGroup: boolean
  otherUser?: User
  lastMessage?: {
    content: string
    timestamp: Date
    senderName: string
  }
  updatedAt: Date
}

export interface Message {
  id: string
  content: string
  username: string
  timestamp: Date
  userId?: string
  deliveryStatus?: 'sent' | 'delivered' | 'read'
  messageType?: string
  conversationId?: string
}

/**
 * Create or get existing conversation between two users
 */
export const createOrGetConversation = async (userId1: string, userId2: string): Promise<Conversation | null> => {
  try {
    const response = await fetch('/api/conversations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId1,
        userId2,
        isGroup: false
      }),
    })

    const data = await response.json()

    if (data.success) {
      return data.conversation
    }

    console.error('Failed to create conversation:', data.error)
    return null
  } catch (error) {
    console.error('Error creating conversation:', error)
    return null
  }
}

/**
 * Fetch messages for a conversation
 */
export const fetchConversationMessages = async (conversationId: string): Promise<Message[]> => {
  try {
    const response = await fetch(`/api/messages?conversationId=${conversationId}`)
    const data = await response.json()

    if (data.success) {
      return data.messages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }))
    }

    console.error('Failed to fetch messages:', data.error)
    return []
  } catch (error) {
    console.error('Error fetching messages:', error)
    return []
  }
}

/**
 * Get all users for the users list
 */
export const fetchUsers = async (): Promise<User[]> => {
  try {
    const response = await fetch('/api/users')
    const data = await response.json()

    if (data.success) {
      return data.users
    }

    console.error('Failed to fetch users:', data.error)
    return []
  } catch (error) {
    console.error('Error fetching users:', error)
    return []
  }
}

/**
 * Format timestamp for display
 */
export const formatMessageTime = (timestamp: Date): string => {
  const now = new Date()
  const messageDate = new Date(timestamp)

  // If it's today, show time
  if (messageDate.toDateString() === now.toDateString()) {
    return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // If it's this week, show day name
  const diffInDays = Math.floor((now.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24))
  if (diffInDays < 7) {
    return messageDate.toLocaleDateString([], { weekday: 'short' })
  }

  // Otherwise show date
  return messageDate.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

/**
 * Generate conversation name for display
 */
export const getConversationDisplayName = (conversation: Conversation, currentUserId: string): string => {
  if (conversation.isGroup) {
    return conversation.name || 'Group Chat'
  }

  return conversation.otherUser?.username || 'Unknown User'
}

/**
 * Check if user is currently online
 */
export const isUserOnline = (user: User): boolean => {
  return user.isOnline || false
}
