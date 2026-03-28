# 🚌 Real-Time Bus Tracking Application

A minimal, beginner-friendly real-time bus tracking web application built with Node.js, Express, Socket.io, and Leaflet OpenStreetMap.

## Features

✅ **Real-time Location Tracking** - Track bus locations in real-time using WebSockets
✅ **Live Map View** - Interactive map powered by Leaflet and OpenStreetMap
✅ **Path Visualization** - See the bus route as a polyline on the map
✅ **Simple UI** - Clean, intuitive interface for both drivers and passengers
✅ **Multiple Buses** - Support for tracking multiple buses simultaneously
✅ **Responsive Design** - Works on desktop, tablet, and mobile devices
✅ **No Database Required** - In-memory storage for simplicity
✅ **🔐 Token-Based Security** - Only authorized drivers can share location
✅ **Single Tracker Per Bus** - Only one active tracker allowed per bus
✅ **Auto Reset** - Tracker auto-resets after 20 seconds of inactivity

## Project Structure

```
dh-map/
├── server.js              # Backend server (Express + Socket.io)
├── package.json           # Dependencies
├── public/
│   ├── index.html         # Landing page (bus selection)
│   ├── track.html         # Passenger tracking page
│   ├── tracker.html       # Driver location sharing page
│   └── style.css          # Unified styles
└── README.md              # This file
```

## Tech Stack

- **Backend**: Node.js + Express + Socket.io
- **Frontend**: Plain HTML5 + CSS3 + JavaScript (ES6)
- **Mapping**: Leaflet + OpenStreetMap (Tile Layer)
- **Real-time**: WebSockets (Socket.io)
- **Deployment**: Local/Self-hosted

## Installation

### Prerequisites
- Node.js (v14 or higher) - [Download](https://nodejs.org/)
- npm (comes with Node.js)
- Any modern web browser (Chrome, Firefox, Safari, Edge)

### Steps

1. **Navigate to the project directory**
   ```bash
   cd "c:\Users\tirth\OneDrive\Desktop\dh map"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```
   
   Or for development:
   ```bash
   node server.js
   ```

4. **Open in browser**
   - Navigate to `http://localhost:3000`
   - The server will run on port 3000 by default

## Usage

### User Workflow (Passenger)

1. Open `http://localhost:3000`
2. Click on a bus to select it (Dhanlaxmi 1 or Dhanlaxmi 2)
3. View real-time location on the interactive map
4. See the bus path as it moves
5. Click "Reset Path" to clear the route history
6. Click "Back" to return to bus selection

### Driver Workflow (Bus Driver) - SECURE TOKENS REQUIRED

⚠️ **Important**: Drivers must use a secure token-based URL to start tracking.

**Tokens:**
```
Bus 1 (Dhanlaxmi 1): SECRET123
Bus 2 (Dhanlaxmi 2): SECRET456
```

**How to Access:**

1. Open secure tracker URL with token:
   - Bus 1: `http://localhost:3000/tracker.html?busId=bus1&token=SECRET123`
   - Bus 2: `http://localhost:3000/tracker.html?busId=bus2&token=SECRET456`

2. The token will be auto-loaded from the URL
3. Click "Start Sharing Location"
4. Allow location permissions when prompted
5. Your location will be sent every 3-5 seconds to all tracking users

**What you'll see:**
- Current latitude/longitude
- GPS accuracy in meters
- Real-time speed (km/h)
- Number of locations sent to server
- Status: Green ✅ if sending, Red ❌ if error

6. Click "Stop Sharing Location" to end tracking

---

## 🔐 Security Features

### Token-Based Authorization
- Each bus has a secret token that drivers must provide
- Location data is rejected if token is missing or invalid
- Tokens are checked on every location update

### Single Tracker Per Bus
- Only ONE driver can actively track per bus at a time
- If another driver tries to connect with a valid token, they're rejected with `TRACKER_IN_USE` error
- First valid sender becomes the active tracker

### Auto-Reset Logic
- If a tracker stops sending for 20 seconds, they're automatically disconnected
- The next driver with a valid token can take over
- Prevents ghost trackers from blocking the bus

### Protected URLs
- Tracker page is NOT linked on the landing page
- Must access via secure URL with token: `/tracker.html?busId=busX&token=SECRETX`
- Invalid token URLs show authentication error

## How It Works

### Real-time Communication (Socket.io)

**Client → Server (Location Update - WITH TOKEN)**
```javascript
socket.emit('location', {
  busId: 'bus1',       // Unique bus identifier
  token: 'SECRET123',  // 🔐 REQUIRED for authentication
  lat: 23.1815,        // Latitude
  lng: 79.9864         // Longitude
});
```

**Server Validation:**
1. ✅ Check if token matches busId
2. ✅ Check if sender is the active tracker for this bus
3. ✅ If valid, update location and broadcast
4. ❌ If invalid, reject with error

**Server → All Clients (Location Broadcast)**
```javascript
io.emit('busLocation', {
  busId: 'bus1',
  lat: 23.1815,
  lng: 79.9864,
  name: 'Dhanlaxmi 1',
  timestamp: 1706123456789  // When location was received
});
```

### Data Flow & Security

```
Driver (Browser)
    ↓ [Token from URL] + [Geolocation]
    └─→ Tracker Page (tracker.html?busId=bus1&token=SECRET123)
         ↓ [Validate: Token = SECRET123?]
         └─→ Socket.io Server
              ↓ [Check: Is this the active tracker?]
              ├─→ YES: Accept + Update + Broadcast
              └─→ NO: Reject (TRACKER_IN_USE)
                  
         Broadcast
              ↓
         Tracking Page (track.html?busId=bus1)
              ↓ [Validate: busId matches?]
              └─→ Update Map & Path
                  └─→ Calculate Status (Live/Weak/Offline)
```

### Single Tracker Per Bus Logic

```
Bus1 State: activeTrackers.bus1 = { socketId: null }

[Driver A connects with valid token]
├─ socketId = "abc123"
├─ activeTrackers.bus1.socketId = "abc123"  ✅ ACCEPTED
└─ Start 20-second timeout

[Driver B tries to connect with valid token]
├─ socketId = "xyz789"
├─ activeTrackers.bus1.socketId = "abc123" (not empty!)
├─ Reject: "TRACKER_IN_USE"
└─ Driver B gets error

[Driver A stops sending for 20 seconds]
├─ Timeout triggered
├─ activeTrackers.bus1.socketId = null  (cleared)
└─ Bus1 is now available

[Driver B can now connect]
├─ socketId = "xyz789"
├─ activeTrackers.bus1.socketId = "xyz789"  ✅ ACCEPTED
└─ Start new 20-second timeout
```

### Status Indicator Logic (Tracking Page)

The frontend calculates freshness based on server timestamp:

```javascript
secondsAgo = (Date.now() - timestamp) / 1000

if (secondsAgo < 10)  → 🟢 Live      (fresh data)
if (secondsAgo < 30)  → 🟡 Weak      (slightly stale)
if (secondsAgo >= 30) → 🔴 Offline   (old or lost signal)
```

## Pages Explained

### 1. Landing Page (`/`)
- Shows two bus selection buttons
- Simple gradient design
- Information about how to use the app
- Link to tracker page for drivers

### 2. Tracking Page (`/track.html?busId=bus1`)
- Full-screen interactive Leaflet map
- Bus location marker with label
- Path visualization (polyline)
- Real-time location updates
- **Status Indicators:**
  - 🟢 **Live** - Location updated less than 10 seconds ago
  - 🟡 **Weak** - Location is 10-30 seconds old (tracker may be having issues)
  - 🔴 **Offline** - Location is older than 30 seconds (tracker may have stopped)
- Current coordinates and "Last updated X seconds ago" counter
- Auto-updating timer that refreshes every second

#### Tracker Page (`/tracker.html?busId=busX&token=SECRETX`)
- Simple interface for drivers with token validation
- Token and Bus ID pre-loaded from secure URL
- Start/Stop location sharing buttons
- Real-time statistics:
  - Current latitude/longitude (6 decimal places)
  - GPS accuracy in meters
  - Current speed in km/h
  - Number of locations successfully sent
- Status display with real-time feedback
- Important safety notes for drivers
- Connection status indicator

## Customization

### Change Tokens (IMPORTANT FOR SECURITY) 🔐

Now using environment variables instead of hardcoded tokens.

**Local Development:**

Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

Edit `.env` and set secure tokens:
```
BUS1_TOKEN=your_secret_token_123
BUS2_TOKEN=your_secret_token_456
```

Then restart the server:
```bash
npm start
```

You should see:
```
✅ Bus 1 Token: Loaded ✓
✅ Bus 2 Token: Loaded ✓
```

**For Deployment (Render/Heroku):**

See [DEPLOYMENT.md](DEPLOYMENT.md) for instructions on setting environment variables on Render.

### Change Tracker Timeout (Auto Reset)

Edit `server.js`:
```javascript
const TRACKER_TIMEOUT = 20000;  // Change to 30000 for 30 seconds
```

### Change Port
Edit `server.js`:
```javascript
const PORT = process.env.PORT || 3000;  // Change 3000 to your desired port
```

### Add More Buses
Edit `server.js`:
```javascript
const buses = {
  bus1: { id: 'bus1', name: 'Dhanlaxmi 1', lat: 23.1815, lng: 79.9864 },
  bus2: { id: 'bus2', name: 'Dhanlaxmi 2', lat: 23.1825, lng: 79.9754 },
  bus3: { id: 'bus3', name: 'Dhanlaxmi 3', lat: 23.1835, lng: 79.9844 }  // Add new bus
};
```

Also add to HTML:
```html
<option value="bus3">Dhanlaxmi 3</option>
```

### Change Map Center
Edit `track.html`:
```javascript
function initMap() {
  map = L.map('map').setView([23.1815, 79.9864], 13);  // Change coordinates here
  // ...
}
```

### Adjust GPS Update Interval
Edit `tracker.html`:
```javascript
watchId = navigator.geolocation.watchPosition(
  // ... callback ...
  {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0    // Change 0 to delay updates
  }
);
```

### Change Colors
Edit `style.css` - Look for gradient colors:
```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

## Features Explained

### Real-time Updates
- Uses WebSockets for instant bi-directional communication
- No polling required
- Low latency (<100ms typically)

### Path Tracking
- Stores all coordinates in an array
- Draws polyline on the map
- Can be reset with the "Reset Path" button
- Automatically clears on page reload

### Automatic Reconnection
- Socket.io handles automatic reconnection
- Status indicator shows connection state
- Graceful error handling

### Responsive Design
- Works on all screen sizes
- Mobile-friendly interface
- Touch-friendly buttons
- Adaptive map container

## Troubleshooting

### Security & Token Issues

**"Invalid token. Unauthorized tracker."**
- Check that token in URL matches the TOKENS in server.js
- Ensure token is passed in the URL: `?busId=bus1&token=SECRET123`

**"Another tracker is already active for this bus"**
- Another driver is currently tracking this bus
- Wait for them to finish, or they'll auto-disconnect after 20 seconds of inactivity
- Check browser console to see which socket is active

**"Connection error" on tracker page**
- Verify server is running (`npm start`)
- Check that tracker URL includes both busId and token
- Look at browser console for specific error details

### Other Issues

### Port Already in Use
```bash
# Windows - Find and kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or change port in server.js
const PORT = 3001;
```

### Location Permission Denied
- Make sure HTTPS is enabled (if deployed)
- Check browser location permissions
- Allow geolocation when prompted
- Ensure GPS is enabled on device

### Map Not Loading
- Check internet connection (OSM tiles require internet)
- Verify Leaflet and Socket.io CDN links
- Check browser console for errors

### Socket Not Connecting
- Ensure server is running
- Check firewall settings
- Verify localhost:3000 is accessible
- Check browser console for connection errors

### Marker Not Updating
- Verify driver is sending location (check tracker.html status)
- Confirm correct busId is being used
- Check browser console for errors
- Refresh the page

## Performance Tips

1. **Limit Path Length** - Reset path periodically to avoid memory issues
2. **Optimize Update Frequency** - Adjust geolocation watchPosition settings
3. **Minimize Connections** - Don't open too many tracking pages simultaneously
4. **Clear Browser Cache** - If facing issues, clear cache and reload

## Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome  | ✅ Full |
| Firefox | ✅ Full |
| Safari  | ✅ Full |
| Edge    | ✅ Full |
| IE 11   | ❌ Not supported |

## Limitations (By Design)

- **In-Memory Storage**: Data lost on server restart
- **Single Server**: No clustering or load balancing
- **Manual Bus Management**: No admin panel for adding buses
- **No Authentication**: Anyone can access all features
- **No Database**: No historical tracking data

## Future Enhancements

- Add database (MongoDB/PostgreSQL) for persistent storage
- Add authentication and user roles
- Add admin panel for bus management
- Add historical route playback
- Add ETA predictions
- Add multiple map layers
- Add offline support
- Add analytics dashboard

## License

MIT License - Feel free to use and modify for learning purposes

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review browser console for errors
3. Verify all dependencies are installed
4. Ensure Node.js version is compatible

---

**Enjoy tracking! 🚌📍**
