'use client'

import { useState, useEffect, useRef } from 'react'
import ChatMessage from '@/components/ChatMessage'
import MessageInput from '@/components/MessageInput'
import UsersList from '@/components/UsersList'
import ConversationsList from '@/components/ConversationsList'
import ConnectionDebug from '@/components/ConnectionDebug'
import { useSocket } from '@/hooks/useSocket'
import {
  createOrGetConversation,
  fetchConversationMessages,
  fetchUsers,
  type User,
  type Conversation,
  type Message
} from '@/utils/chatUtils'

export default function ChatApp() {
  const [messages, setMessages] = useState<Message[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [currentUser, setCurrentUser] = useState<string>('Travis Taylor')
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [currentConversationId, setCurrentConversationId] = useState<string>('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'users' | 'conversations'>('conversations')
  const [typingUsers, setTypingUsers] = useState<{ [key: string]: string[] }>({})
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())
  const [loadingMessages, setLoadingMessages] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load saved user from localStorage or default
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser')
    if (savedUser) {
      setCurrentUser(savedUser)
    }
  }, [])

  // Save user to localStorage when changed
  useEffect(() => {
    localStorage.setItem('currentUser', currentUser)
  }, [currentUser])

  // Initialize Socket.IO connection
  const {
    socket,
    isConnected,
    joinConversation,
    leaveConversation,
    sendMessage: sendSocketMessage,
    markMessagesAsRead,
    setTyping
  } = useSocket(currentUserId, currentUser, {
    onNewMessage: (message) => {
      console.log('📨 Real-time message received:', message)
      setMessages(prev => [...prev, {
        ...message,
        timestamp: new Date(message.timestamp)
      }])
      scrollToBottom()
    },
    onUserOnline: (user) => {
      console.log('👋 User came online:', user.username)
      setOnlineUsers(prev => new Set(prev).add(user.id))
      setUsers(prev => prev.map(u =>
        u.id === user.id ? { ...u, isOnline: true } : u
      ))
    },
    onUserOffline: (user) => {
      console.log('👋 User went offline:', user.username)
      setOnlineUsers(prev => {
        const newSet = new Set(prev)
        newSet.delete(user.id)
        return newSet
      })
      setUsers(prev => prev.map(u =>
        u.id === user.id ? { ...u, isOnline: false } : u
      ))
    },
    onUserTyping: (data) => {
      if (data.conversationId === currentConversationId) {
        setTypingUsers(prev => {
          const newTyping = { ...prev }
          if (!newTyping[data.conversationId]) {
            newTyping[data.conversationId] = []
          }

          if (data.isTyping && !newTyping[data.conversationId].includes(data.username)) {
            newTyping[data.conversationId].push(data.username)
          } else if (!data.isTyping) {
            newTyping[data.conversationId] = newTyping[data.conversationId].filter(u => u !== data.username)
          }

          return newTyping
        })
      }
    },
    onMessagesRead: (data) => {
      if (data.conversationId === currentConversationId) {
        setMessages(prev => prev.map(msg =>
          data.messageIds.includes(msg.id) ? { ...msg, deliveryStatus: 'read' } : msg
        ))
      }
    }
  })

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load initial data
  useEffect(() => {
    const initializeData = async () => {
      try {
        // Fetch users
        const usersData = await fetchUsers()
        setUsers(usersData)

        // Set current user ID (in a real app, this would come from auth)
        const currentUserData = usersData.find(u => u.username === currentUser)
        if (currentUserData) {
          setCurrentUserId(currentUserData.id)
        }
      } catch (error) {
        console.error('Error initializing data:', error)
      }
    }

    initializeData()
  }, [currentUser])

  // Handle user selection for starting new conversation
  const handleUserSelect = async (user: User) => {
    if (!currentUserId || user.id === currentUserId) return

    console.log('🔄 Starting conversation with:', user.username)
    setSelectedUser(user)
    setLoadingMessages(true)

    try {
      // Create or get existing conversation
      const conversation = await createOrGetConversation(currentUserId, user.id)

      if (conversation) {
        setSelectedConversation(conversation)
        setCurrentConversationId(conversation.id)

        // Load messages for this conversation
        const messages = await fetchConversationMessages(conversation.id)
        setMessages(messages)

        // Join the conversation for real-time updates
        if (joinConversation) {
          joinConversation(conversation.id)
        }

        console.log('✅ Conversation loaded:', conversation.id, 'with', messages.length, 'messages')
      }
    } catch (error) {
      console.error('Error starting conversation:', error)
    } finally {
      setLoadingMessages(false)
    }
  }

  // Handle conversation selection from conversations list
  const handleConversationSelect = async (conversation: Conversation) => {
    if (conversation.id === currentConversationId) return

    console.log('🔄 Switching to conversation:', conversation.id)
    setSelectedConversation(conversation)
    setCurrentConversationId(conversation.id)
    setLoadingMessages(true)

    // Leave current conversation
    if (currentConversationId && leaveConversation) {
      leaveConversation(currentConversationId)
    }

    try {
      // Load messages for this conversation
      const messages = await fetchConversationMessages(conversation.id)
      setMessages(messages)

      // Join the new conversation for real-time updates
      if (joinConversation) {
        joinConversation(conversation.id)
      }

      console.log('✅ Conversation loaded:', conversation.id, 'with', messages.length, 'messages')
    } catch (error) {
      console.error('Error loading conversation:', error)
    } finally {
      setLoadingMessages(false)
    }
  }

  const handleSendMessage = async (content: string) => {
    console.log('💬 Send message called with:', content, 'conversationId:', currentConversationId)
    if (!currentConversationId) {
      console.log('❌ No conversation ID available')
      return
    }

    const messageId = Date.now().toString()
    const newMessage: Message = {
      id: messageId,
      content,
      username: currentUser,
      timestamp: new Date(),
      deliveryStatus: 'sent'
    }

    // Add message locally first for immediate UI update (optimistic update)
    setMessages(prev => [...prev, newMessage])
    scrollToBottom()

    // Send message via Socket.IO for real-time delivery
    if (socket && isConnected) {
      console.log('📤 Sending via Socket.IO for real-time delivery')
      sendSocketMessage({
        conversationId: currentConversationId,
        content,
        messageId
      })
    }

    // Send to backend API for persistence
    try {
      console.log('📤 Sending message to API for persistence:', { content, username: currentUser, conversationId: currentConversationId })
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          username: currentUser,
          conversationId: currentConversationId,
          messageType: 'text',
          deliveryStatus: 'sent'
        }),
      })

      console.log('📡 Message API response status:', response.status)
      if (response.ok) {
        console.log('✅ Message persisted successfully')
        const savedMessage = await response.json()

        // Update the optimistic message with server data and mark as delivered
        setMessages(prev => prev.map(msg =>
          msg.id === messageId ? {
            ...savedMessage.message,
            timestamp: new Date(savedMessage.message.timestamp),
            deliveryStatus: 'delivered' // Mark as delivered once persisted
          } : msg
        ))
      } else {
        console.error('❌ Message persistence failed')
        // Remove the optimistic message if send failed
        setMessages(prev => prev.filter(msg => msg.id !== messageId))
      }
    } catch (error) {
      console.error('❌ Failed to persist message:', error)
      // Remove the optimistic message if send failed
      setMessages(prev => prev.filter(msg => msg.id !== messageId))
    }
  }



  // Handle user selection and create/get conversation

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } fixed lg:relative lg:translate-x-0 inset-y-0 left-0 z-50 w-80 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out lg:block`}>

        {/* User Profile Header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                {currentUser.charAt(0)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-gray-900">{currentUser}</h2>
              <p className="text-sm text-gray-500">Online</p>
            </div>
            {/* Quick User Switcher for Testing */}
            <div className="relative">
              <select
                value={currentUser}
                onChange={(e) => {
                  setCurrentUser(e.target.value)
                  // Reset conversation when switching users
                  setSelectedConversation(null)
                  setSelectedUser(null)
                  setCurrentConversationId('')
                  setMessages([])
                }}
                className="text-xs bg-transparent border border-gray-300 rounded px-2 py-1 text-gray-600 hover:bg-gray-50"
              >
                <option value="Travis Taylor">Travis Taylor</option>
                <option value="Alex Johnson">Alex Johnson</option>
                <option value="Sarah Wilson">Sarah Wilson</option>
                <option value="Mike Chen">Mike Chen</option>
                <option value="Emma Davis">Emma Davis</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('conversations')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'conversations'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Chats
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                activeTab === 'users'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Users
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-100">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder={activeTab === 'conversations' ? 'Search conversations' : 'Search users'}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Content based on active tab */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'conversations' ? (
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                  Recent Conversations
                </h3>
                <span className="text-sm text-gray-400">
                  {isConnected && <span className="text-green-500">● Connected</span>}
                  {!isConnected && <span className="text-red-500">● Disconnected</span>}
                </span>
              </div>
              <ConversationsList
                currentUserId={currentUserId}
                selectedConversation={selectedConversation}
                onConversationSelect={handleConversationSelect}
              />
            </div>
          ) : (
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                  All Users
                </h3>
                <span className="text-sm text-gray-400">
                  {users.filter(u => u.isOnline && u.id !== currentUserId).length} online
                </span>
              </div>
              <UsersList
                users={users.filter(user => user.id !== currentUserId)}
                selectedUser={selectedUser}
                onUserSelect={handleUserSelect}
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {selectedConversation ? (
              <>
                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                    {selectedConversation.isGroup
                      ? (selectedConversation.name?.charAt(0) || 'G')
                      : (selectedConversation.otherUser?.username.charAt(0) || '?')
                    }
                  </div>
                  {!selectedConversation.isGroup && selectedConversation.otherUser?.isOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  )}
                </div>
                <div>
                  <h1 className="font-semibold text-gray-900">
                    {selectedConversation.isGroup ? selectedConversation.name : selectedConversation.otherUser?.username}
                  </h1>
                  <p className="text-sm text-gray-600">
                    {selectedConversation.isGroup
                      ? 'Group conversation'
                      : (selectedConversation.otherUser?.isOnline ? 'Online' : 'Offline')
                    }
                    {loadingMessages && ' • Loading messages...'}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Chat Application</h1>
                <p className="text-sm text-gray-600">Select a conversation or user to start chatting</p>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {selectedConversation ? (
            <div className="space-y-4 max-w-4xl mx-auto">
              {(() => {
                console.log('🎨 Rendering UI - Selected user:', selectedUser?.username, 'Messages count:', messages.length);
                return null;
              })()}

              {/* Connection Status */}
              {!isConnected && (
                <div className="text-center p-2 bg-yellow-100 border border-yellow-300 rounded-lg text-yellow-800 text-sm">
                  ⚠️ Connection lost - Messages may not be delivered in real-time
                </div>
              )}

              {messages.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isOwnMessage={message.username === currentUser}
                  />
                ))
              )}

              {/* Typing Indicator */}
              {typingUsers[currentConversationId] && typingUsers[currentConversationId].length > 0 && (
                <div className="flex justify-start">
                  <div className="bg-gray-200 px-4 py-2 rounded-2xl rounded-bl-md">
                    <div className="flex items-center space-x-1">
                      <span className="text-sm text-gray-600">
                        {typingUsers[currentConversationId].join(', ')} {typingUsers[currentConversationId].length === 1 ? 'is' : 'are'} typing
                      </span>
                      <div className="flex space-x-1">
                        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce"></div>
                        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Start a conversation</h3>
                <p className="text-gray-500">Select a conversation or user from the sidebar to begin chatting</p>
              </div>
            </div>
          )}
        </div>

        {/* Message Input */}
        {selectedConversation && (
          <div className="bg-white border-t border-gray-200 p-4">
            <MessageInput
              onSendMessage={handleSendMessage}
              onTyping={(isTyping: boolean) => {
                if (currentConversationId && socket) {
                  setTyping(currentConversationId, isTyping)
                }
              }}
            />
          </div>
        )}
      </div>

      {/* Debug Component */}
      <ConnectionDebug socket={socket} isConnected={isConnected} />
    </div>
  )
}
