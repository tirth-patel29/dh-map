const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ========== SECURITY: Bus Tokens (from environment variables) ==========
const TOKENS = {
  bus1: process.env.BUS1_TOKEN,
  bus2: process.env.BUS2_TOKEN
};

// Warn if tokens are missing
if (!process.env.BUS1_TOKEN || !process.env.BUS2_TOKEN) {
  console.warn('⚠️  WARNING: Tokens are not set in environment variables!');
  console.warn('   Set BUS1_TOKEN and BUS2_TOKEN environment variables before running on Render.');
  console.warn('   For local development, you can set them manually or create a .env file.');
}

// In-memory bus locations
const buses = {
  bus1: {
    id: 'bus1',
    name: 'Dhanlaxmi 1',
    lat: 23.1815,
    lng: 79.9864,
    lastSeen: null        // Track last location update time
  },
  bus2: {
    id: 'bus2',
    name: 'Dhanlaxmi 2',
    lat: 23.1825,
    lng: 79.9754,
    lastSeen: null        // Track last location update time
  }
};

// ========== SECURITY: Active Trackers ==========
// Only ONE socket per bus can send location data
const activeTrackers = {
  bus1: { socketId: null, resetTimer: null },
  bus2: { socketId: null, resetTimer: null }
};

// TIMEOUT after 20 seconds of no data = allow new tracker
const TRACKER_TIMEOUT = 20000;

// Route for landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  // Send current bus locations to new user
  socket.emit('initialBuses', buses);

  // Listen for location updates from tracker
  socket.on('location', (data) => {
    const { busId, token, lat, lng } = data;

    // ========== SECURITY CHECK 1: Validate token ==========
    if (!busId || !token || !buses[busId]) {
      console.log(`❌ Invalid location data from ${socket.id}`);
      socket.emit('locationError', { 
        error: 'Invalid busId or missing token',
        code: 'INVALID_DATA'
      });
      return;
    }

    // ========== SECURITY CHECK 2: Verify token ==========
    if (token !== TOKENS[busId]) {
      console.log(`❌ SECURITY: Invalid token for ${busId} from ${socket.id}`);
      socket.emit('locationError', { 
        error: 'Invalid token. Unauthorized tracker.',
        code: 'INVALID_TOKEN'
      });
      return;
    }

    // ========== SECURITY CHECK 3: Only ONE active tracker per bus ==========
    const tracker = activeTrackers[busId];
    
    // If no active tracker, this socket becomes the tracker
    if (!tracker.socketId) {
      tracker.socketId = socket.id;
      console.log(`✅ Tracker activated for ${busId}: ${socket.id}`);
    }

    // Reject if different socket tries to send (only active tracker allowed)
    if (tracker.socketId !== socket.id) {
      console.log(`⚠️  Rejected location from ${socket.id}. Active tracker is ${tracker.socketId}`);
      socket.emit('locationError', { 
        error: 'Another tracker is already active for this bus',
        code: 'TRACKER_IN_USE'
      });
      return;
    }

    // ========== Update bus location ==========
    buses[busId].lat = lat;
    buses[busId].lng = lng;
    buses[busId].lastSeen = Date.now();  // Record timestamp

    // Broadcast updated location to all tracking clients
    io.emit('busLocation', {
      busId: busId,
      lat: lat,
      lng: lng,
      name: buses[busId].name,
      timestamp: buses[busId].lastSeen
    });

    console.log(`📍 Bus ${busId} location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);

    // ========== AUTO-RESET TRACKER after 20 seconds of inactivity ==========
    // Clear existing timeout for this bus
    if (tracker.resetTimer) {
      clearTimeout(tracker.resetTimer);
    }

    // Set new timeout - if no location received in 20 seconds, allow new tracker
    tracker.resetTimer = setTimeout(() => {
      console.log(`⏱️  Tracker timeout for ${busId}. Resetting...`);
      const wasActive = tracker.socketId !== null;
      tracker.socketId = null;
      tracker.resetTimer = null;
      // Only notify if tracker was actually active
      if (wasActive) {
        io.emit('trackerReset', { busId: busId });
      }
    }, TRACKER_TIMEOUT);

    socket.emit('locationAck', { status: 'accepted', busId: busId });
  });

  // Listen for tracker connection
  socket.on('trackerStarted', (data) => {
    const { busId, token } = data;
    
    // Validate token before confirming
    if (!TOKENS[busId] || token !== TOKENS[busId]) {
      socket.emit('trackerError', { 
        error: 'Invalid credentials',
        code: 'AUTH_FAILED'
      });
      return;
    }
    
    console.log(`🚀 Tracker started for ${busId}`);
    socket.emit('trackerConfirmed', { status: 'connected', busId: busId });
  });

  // Handle disconnection - cleanup active tracker
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);

    // If this socket was an active tracker, reset it
    Object.keys(activeTrackers).forEach(busId => {
      if (activeTrackers[busId].socketId === socket.id) {
        console.log(`🔌 Tracker disconnected for ${busId}`);
        
        // Clear timeout
        if (activeTrackers[busId].resetTimer) {
          clearTimeout(activeTrackers[busId].resetTimer);
        }
        
        // Allow new tracker to take over
        activeTrackers[busId].socketId = null;
        activeTrackers[busId].resetTimer = null;
      }
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Bus Tracking Server running on http://localhost:${PORT}`);
  console.log('Open http://localhost:3000 in your browser');
  
  // Show token status (without revealing actual values)
  const bus1Loaded = !!process.env.BUS1_TOKEN;
  const bus2Loaded = !!process.env.BUS2_TOKEN;
  console.log(`✅ Bus 1 Token: ${bus1Loaded ? 'Loaded ✓' : 'NOT SET ❌'}`);
  console.log(`✅ Bus 2 Token: ${bus2Loaded ? 'Loaded ✓' : 'NOT SET ❌'}`);
});
