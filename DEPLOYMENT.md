# Deployment Guide - Bus Tracking App

This guide explains how to deploy the Bus Tracking App to Render using environment variables.

---

## Local Development

### 1. Set Environment Variables

**Option A: Using a .env file**

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Then edit `.env` and add your secure tokens:

```
BUS1_TOKEN=your_secret_token_for_bus1
BUS2_TOKEN=your_secret_token_for_bus2
PORT=3000
```

**Option B: Set directly in terminal**

```bash
# Linux/Mac
export BUS1_TOKEN="your_secret_token_for_bus1"
export BUS2_TOKEN="your_secret_token_for_bus2"

# Windows PowerShell
$env:BUS1_TOKEN="your_secret_token_for_bus1"
$env:BUS2_TOKEN="your_secret_token_for_bus2"
```

### 2. Run Locally

```bash
npm install
npm start
```

You should see:
```
✅ Bus 1 Token: Loaded ✓
✅ Bus 2 Token: Loaded ✓
```

---

## Deployment on Render

### Step 1: Prepare Your Code

Push your code to GitHub with these files:
- `server.js` (updated with env variables)
- `package.json`
- `public/` folder
- `.env.example` (for reference)
- `.gitignore` (so .env is not committed)

**Important:** Never commit `.env` to repository!

### Step 2: Create Render Service

1. Go to [render.com](https://render.com/)
2. Sign up / Log in
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Fill in details:
   - **Name**: `bus-tracking-app`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`

### Step 3: Set Environment Variables

1. In Render dashboard, go to your service
2. Click "Environment"
3. Add these variables:

| Key | Value |
|-----|-------|
| `BUS1_TOKEN` | `your_secret_token_for_bus1` |
| `BUS2_TOKEN` | `your_secret_token_for_bus2` |
| `NODE_ENV` | `production` |

4. Click "Save Changes"
5. Service will auto-redeploy with env variables

### Step 4: Access Your App

Once deployed, your app will be available at:
```
https://bus-tracking-app.onrender.com
```

Check the logs to see:
```
✅ Bus 1 Token: Loaded ✓
✅ Bus 2 Token: Loaded ✓
```

---

## Generating Secure Tokens

Use strong, random tokens for production:

```bash
# Generate random token (Linux/Mac)
openssl rand -base64 32

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Example output:
```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
```

---

## Troubleshooting

### "Tokens are not set in environment variables!" warning

**When running locally:**
- Create `.env` file with tokens
- Or set them manually: `export BUS1_TOKEN="xxx"`

**On Render:**
- Go to Environment settings
- Verify `BUS1_TOKEN` and `BUS2_TOKEN` are set
- Redeploy service

### "Another tracker is already active" error

This means:
- Driver 1 is already tracking this bus
- Wait 20 seconds for auto-reset or Driver 1 must click "Stop"

### Map not loading

- Check browser console for errors
- Ensure OpenStreetMap CDN is accessible
- Internet connection required for tile layers

---

## Production Best Practices

1. ✅ Use strong, random tokens (32+ characters)
2. ✅ Never commit `.env` to git
3. ✅ Rotate tokens periodically
4. ✅ Monitor logs for unauthorized attempts
5. ✅ Use HTTPS (Render provides this automatically)
6. ✅ Set proper CORS in production (if needed)

---

## Support

For issues:
- Check Render logs: Dashboard → Web Service → Logs
- Verify environment variables are set
- Check browser console for client-side errors
