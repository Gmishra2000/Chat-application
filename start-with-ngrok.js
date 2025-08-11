#!/usr/bin/env node

const ngrok = require('ngrok');
const { spawn } = require('child_process');
const path = require('path');

let ngrokUrl = '';
let serverProcess = null;

async function startServer() {
  console.log('🚀 Starting Chat Application Server...');

  // Start the Next.js server with Socket.IO
  serverProcess = spawn('node', ['server.js'], {
    stdio: 'inherit',
    cwd: path.join(__dirname)
  });

  // Wait a moment for server to start
  await new Promise(resolve => setTimeout(resolve, 3000));

  console.log('✅ Server started on http://localhost:3000');
}

async function startNgrok() {
  try {
    console.log('🌐 Starting ngrok tunnel...');

    // Connect to ngrok
    ngrokUrl = await ngrok.connect({
      port: 3000,
      region: 'us', // Change to your preferred region: us, eu, ap, au, sa, jp, in
    });

    console.log('\n🎉 Ngrok tunnel established!');
    console.log('📱 Access your chat app from any device:');
    console.log(`   Public URL: ${ngrokUrl}`);
    console.log(`   Local URL:  http://localhost:3000`);
    console.log('\n📋 Share this URL with others to test multi-device chat!');
    console.log('\n💡 Tips:');
    console.log('   - Open the public URL on your phone/tablet');
    console.log('   - Share with friends to test real-time chat');
    console.log('   - Use different users on different devices');
    console.log('\n🔗 Ngrok Web Interface: http://localhost:4040');
    console.log('\n🛑 Press Ctrl+C to stop both server and ngrok');

  } catch (error) {
    console.error('❌ Error starting ngrok:', error.message);

    if (error.message.includes('authtoken')) {
      console.log('\n💡 To fix this:');
      console.log('   1. Sign up at https://ngrok.com/');
      console.log('   2. Get your authtoken from https://dashboard.ngrok.com/get-started/your-authtoken');
      console.log('   3. Run: npx ngrok authtoken YOUR_TOKEN');
      console.log('   4. Or add it to ngrok.yml file');
    }

    process.exit(1);
  }
}

async function cleanup() {
  console.log('\n🛑 Shutting down...');

  if (serverProcess) {
    serverProcess.kill();
    console.log('✅ Server stopped');
  }

  try {
    await ngrok.disconnect();
    await ngrok.kill();
    console.log('✅ Ngrok tunnel closed');
  } catch (error) {
    console.log('⚠️  Ngrok cleanup warning:', error.message);
  }

  process.exit(0);
}

// Handle process termination
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Start everything
async function main() {
  console.log('🔥 Chat Application with Ngrok - Multi-Device Testing');
  console.log('====================================================\n');

  try {
    await startServer();
    await startNgrok();
  } catch (error) {
    console.error('❌ Startup error:', error);
    await cleanup();
  }
}

main();
