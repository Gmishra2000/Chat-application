# 🔧 Socket.IO Timeout Error - Troubleshooting Guide

## ❌ **Error: timeout**

This error occurs when the Socket.IO client cannot connect to the server within the timeout period.

## 🚀 **Quick Fix Steps**

### **1. Check if Server is Running**
```bash
# Make sure the server is running
npm run dev

# Should see:
🚀 Server ready on http://localhost:3000
🔌 Socket.IO server ready for real-time communication
```

### **2. Kill Port 3000 if Busy**
```bash
# Kill any process using port 3000
lsof -ti:3000 | xargs kill -9

# Then restart
npm run dev
```

### **3. Check Browser Console**
Open browser dev tools (F12) and look for:
- ✅ `🔌 Connecting to Socket.IO server...`
- ✅ `✅ Connected to Socket.IO server: [socket-id]`
- ❌ Connection errors or timeout messages

### **4. Verify Network Connection**
- Make sure you can access `http://localhost:3000` in browser
- Check if any firewall/antivirus is blocking connections
- Try a different browser

## 🔍 **Debug Information**

The app now includes a debug panel in the bottom-right corner that shows:
- Connection status
- Socket ID
- Transport method (websocket/polling)
- Any connection errors

## 🛠 **Enhanced Configuration**

The Socket.IO client now includes:
- ✅ **Increased timeout**: 20 seconds instead of default
- ✅ **Automatic reconnection**: Up to 5 attempts
- ✅ **Fallback transport**: WebSocket + polling
- ✅ **Better error handling**: Connection errors logged
- ✅ **Reconnection feedback**: Shows reconnection attempts

## 🐛 **Common Causes & Solutions**

### **Port Already in Use**
```bash
Error: listen EADDRINUSE: address already in use :::3000
```
**Solution**: `lsof -ti:3000 | xargs kill -9 && npm run dev`

### **Server Not Started**
**Symptoms**: Immediate timeout, no server logs
**Solution**: Make sure to run `npm run dev` first

### **Firewall/Security Software**
**Symptoms**: Connection blocked
**Solution**: Allow Node.js through firewall

### **Browser Issues**
**Symptoms**: Works in one browser but not another
**Solution**: Try incognito mode, clear cache, or different browser

### **Network Proxy/VPN**
**Symptoms**: Timeout in corporate networks
**Solution**: Try without VPN, check proxy settings

## 🎯 **Test Connection**

### **Manual Test**
1. Open `http://localhost:3000` in browser
2. Open browser console (F12)
3. Look for connection messages
4. Check debug panel in bottom-right

### **Server Logs**
When working correctly, you should see:
```bash
🔌 User connected: [socket-id]
👋 User joined: [username] [user-id]
📊 User [user-id] is now online
```

## 🚀 **If All Else Fails**

### **Complete Reset**
```bash
# Stop everything
pkill -f "node server.js"

# Clear port
lsof -ti:3000 | xargs kill -9

# Restart fresh
npm run dev
```

### **Check Dependencies**
```bash
# Reinstall Socket.IO if needed
npm install socket.io socket.io-client
```

### **Alternative Start Methods**
```bash
# Try different start methods
npm run start:server
# or
node server.js
# or
npm run ngrok  # For ngrok testing
```

## 📱 **For Ngrok Users**

If using ngrok and getting timeout:
```bash
# Make sure ngrok authtoken is set
npm run check-ngrok

# Start with ngrok
npm run ngrok
```

---

**Most timeout errors are solved by ensuring the server is running properly. Check the server terminal for any startup errors!** 🚀
