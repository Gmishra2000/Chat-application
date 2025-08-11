import { useState, useEffect, useCallback } from 'react'

interface User {
  id: string
  username: string
  avatar?: string
  isOnline: boolean
  status?: string
}

interface Conversation {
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

interface ConversationsListProps {
  currentUserId: string
  selectedConversation?: Conversation | null
  onConversationSelect: (conversation: Conversation) => void
}

export default function ConversationsList({
  currentUserId,
  selectedConversation,
  onConversationSelect
}: ConversationsListProps) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)

  const fetchConversations = useCallback(async () => {
    try {
      const response = await fetch(`/api/conversations?userId=${currentUserId}`)
      const data = await response.json()

      if (data.success) {
        const transformedConversations = data.conversations.map((conv: any) => ({
          ...conv,
          lastMessage: conv.lastMessage ? {
            ...conv.lastMessage,
            timestamp: new Date(conv.lastMessage.timestamp)
          } : null,
          updatedAt: new Date(conv.updatedAt)
        }))
        setConversations(transformedConversations)
      }
    } catch (error) {
      console.error('Error fetching conversations:', error)
    } finally {
      setLoading(false)
    }
  }, [currentUserId])

  useEffect(() => {
    fetchConversations()
  }, [currentUserId, fetchConversations])

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffInMs = now.getTime() - date.getTime()
    const diffInHours = diffInMs / (1000 * 60 * 60)
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24)

    if (diffInHours < 1) {
      const minutes = Math.floor(diffInMs / (1000 * 60))
      return minutes < 1 ? 'now' : `${minutes}m`
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h`
    } else if (diffInDays < 7) {
      return `${Math.floor(diffInDays)}d`
    } else {
      return date.toLocaleDateString()
    }
  }

  if (loading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1 max-h-96 overflow-y-auto">
      {conversations.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">No conversations yet</p>
          <p className="text-xs mt-1">Select a user to start chatting</p>
        </div>
      ) : (
        conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200 ${
              selectedConversation?.id === conversation.id
                ? 'bg-blue-50 ring-2 ring-blue-500'
                : 'hover:bg-gray-50'
            }`}
            onClick={() => onConversationSelect(conversation)}
          >
            <div className="relative mr-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                {conversation.isGroup ? (
                  <span className="text-sm">{conversation.name?.charAt(0) || 'G'}</span>
                ) : (
                  <span className="text-sm">{conversation.otherUser?.username.charAt(0)}</span>
                )}
              </div>
              {!conversation.isGroup && conversation.otherUser?.isOnline && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-medium text-gray-900 truncate">
                  {conversation.isGroup ? conversation.name : conversation.otherUser?.username}
                </h3>
                {conversation.lastMessage && (
                  <span className="text-xs text-gray-500 ml-2">
                    {formatTime(conversation.lastMessage.timestamp)}
                  </span>
                )}
              </div>

              {conversation.lastMessage ? (
                <p className="text-sm text-gray-600 truncate">
                  {conversation.lastMessage.senderName}: {conversation.lastMessage.content}
                </p>
              ) : (
                <p className="text-sm text-gray-400 italic">No messages yet</p>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
