const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = process.env.PORT || 3000

// Create Next.js app
const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  // Create HTTP server
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true)
      await handle(req, res, parsedUrl)
    } catch (err) {
      console.error('Error occurred handling', req.url, err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  // Create Socket.IO server
  const io = new Server(httpServer, {
    cors: {
      origin: [
        "http://localhost:3000",
        "https://localhost:3000",
        /\.ngrok\.io$/,
        /\.ngrok-free\.app$/,
        /\.ngrok\.app$/
      ],
      methods: ["GET", "POST"],
      credentials: true
    }
  })

  // Store user connections
  const userConnections = new Map() // userId -> socketId
  const socketUsers = new Map()     // socketId -> userId

  // Socket.IO connection handling
  io.on('connection', (socket) => {
    console.log('🔌 User connected:', socket.id)

    // Handle user joining
    socket.on('join-user', (userData) => {
      const { userId, username } = userData
      console.log('👋 User joined:', username, userId)

      // Store connection mapping
      userConnections.set(userId, socket.id)
      socketUsers.set(socket.id, { userId, username })

      // Update user online status in database
      updateUserOnlineStatus(userId, true, socket.id)

      // Broadcast user online status to all clients
      socket.broadcast.emit('user-online', { id: userId, username })
    })

    // Handle joining a conversation
    socket.on('join-conversation', (conversationId) => {
      console.log('📝 User joined conversation:', conversationId)
      socket.join(conversationId)
    })

    // Handle leaving a conversation
    socket.on('leave-conversation', (conversationId) => {
      console.log('📝 User left conversation:', conversationId)
      socket.leave(conversationId)
    })

    // Handle sending messages
    socket.on('send-message', async (messageData) => {
      const { conversationId, content, messageId } = messageData
      const user = socketUsers.get(socket.id)

      if (!user) {
        console.error('❌ No user found for socket:', socket.id)
        return
      }

      console.log('📨 Broadcasting message:', { conversationId, content, from: user.username })

      const message = {
        id: messageId,
        content,
        username: user.username,
        userId: user.userId,
        conversationId,
        timestamp: new Date(),
        deliveryStatus: 'delivered'
      }

      // Broadcast to all users in the conversation except sender
      socket.to(conversationId).emit('new-message', message)

      // Send delivery confirmation to sender
      socket.emit('message-delivered', { messageId, conversationId })
    })

    // Handle typing indicators
    socket.on('typing', (data) => {
      const { conversationId, isTyping } = data
      const user = socketUsers.get(socket.id)

      if (user) {
        socket.to(conversationId).emit('user-typing', {
          userId: user.userId,
          username: user.username,
          conversationId,
          isTyping
        })
      }
    })

    // Handle marking messages as read
    socket.on('mark-read', (data) => {
      const { conversationId, messageIds } = data
      const user = socketUsers.get(socket.id)

      if (user) {
        socket.to(conversationId).emit('messages-read', {
          messageIds,
          conversationId,
          readBy: user.userId
        })
      }
    })

    // Handle disconnection
    socket.on('disconnect', () => {
      const user = socketUsers.get(socket.id)
      console.log('🔌 User disconnected:', socket.id)

      if (user) {
        console.log('👋 User went offline:', user.username)

        // Update user offline status in database
        updateUserOnlineStatus(user.userId, false, null)

        // Clean up mappings
        userConnections.delete(user.userId)
        socketUsers.delete(socket.id)

        // Broadcast user offline status to all clients
        socket.broadcast.emit('user-offline', { id: user.userId, username: user.username })
      }
    })
  })

  // Helper function to update user online status
  async function updateUserOnlineStatus(userId, isOnline, socketId) {
    try {
      // You can implement database update here if needed
      console.log(`📊 User ${userId} is now ${isOnline ? 'online' : 'offline'}`)
    } catch (error) {
      console.error('❌ Error updating user status:', error)
    }
  }

  // Start the server
  httpServer
    .once('error', (err) => {
      console.error(err)
      process.exit(1)
    })
    .listen(port, () => {
      console.log(`🚀 Server ready on http://${hostname}:${port}`)
      console.log(`🔌 Socket.IO server ready for real-time communication`)
    })
})
