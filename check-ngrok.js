#!/usr/bin/env node

const { exec } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

console.log('🔍 Checking Ngrok Setup...\n');

// Check if ngrok is installed
console.log('📦 Checking ngrok installation...');
exec('npx ngrok version', (error, stdout, stderr) => {
  if (error) {
    console.log('❌ Ngrok not found locally');
    console.log('✅ Will be installed when you run: npm run ngrok');
  } else {
    console.log('✅ Ngrok installed:', stdout.trim());
  }

  // Check for authtoken
  checkAuthToken();
});

function checkAuthToken() {
  console.log('\n🔐 Checking ngrok authtoken...');

  exec('npx ngrok config check', (error, stdout, stderr) => {
    if (error || stderr.includes('missing') || stderr.includes('invalid')) {
      console.log('❌ Ngrok authtoken not configured');
      console.log('\n💡 To fix this:');
      console.log('   1. Sign up at https://ngrok.com/');
      console.log('   2. Get authtoken: https://dashboard.ngrok.com/get-started/your-authtoken');
      console.log('   3. Run: npx ngrok authtoken YOUR_TOKEN');
      console.log('\n🚀 Then run: npm run ngrok');
    } else {
      console.log('✅ Ngrok authtoken configured');
      console.log('\n🎉 Ready to use! Run: npm run ngrok');

      // Show current configuration
      exec('npx ngrok config view', (error, configOutput) => {
        if (!error && configOutput) {
          console.log('\n📋 Current ngrok config:');
          console.log(configOutput);
        }
      });
    }
  });
}

console.log('📱 Multi-device testing setup:');
console.log('   Local: http://localhost:3000');
console.log('   Ngrok: Will provide public HTTPS URL');
console.log('   Share: Public URL with friends/devices\n');
