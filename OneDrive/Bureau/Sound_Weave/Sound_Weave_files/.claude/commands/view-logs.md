# View Server Logs

Check the server output for debugging and monitoring.

**Note:** Server is running in background. Use this command to see its logs.

```bash
# Check if server is running
ps aux | grep "npm start"

# Or check logs directly if available
tail -f ./logs/server.log
```

---

## 📊 What to Look For in Logs

### ✅ Successful Messages
```
🎵 MusicGen Wrapper listening on http://0.0.0.0:3000
Services initialized
Storage initialized successfully
```

### ⚠️ Warnings to Monitor
```
REPLICATE_API_TOKEN is missing
Generation took longer than expected
Storage directory not found
```

### ❌ Errors to Fix
```
EADDRINUSE: Port 3000 already in use
Cannot find module 'express'
REPLICATE_API_TOKEN is required
Connection refused
```

---

## 🔧 Troubleshooting from Logs

### "Port 3000 already in use"
```bash
# Kill existing process
lsof -i :3000 | grep node | awk '{print $2}' | xargs kill -9
# Then restart
npm start
```

### "Cannot find module"
```bash
npm install
npm start
```

### "REPLICATE_API_TOKEN is required"
```bash
# Check .env file
cat .env | grep REPLICATE_API_TOKEN

# If missing, add your token
echo "REPLICATE_API_TOKEN=r8_YOUR_TOKEN" >> .env
```

---

## 📝 Log Levels

By default, logs show:
- **INFO**: Important events (server start, generation completed)
- **ERROR**: Failed operations (API errors, validation failures)
- **WARN**: Potential issues (rate limiting, slow responses)

To see DEBUG logs:
```bash
LOG_LEVEL=debug npm start
```

---

## 💾 Accessing Logs in Production

Logs are stored in Pino format. To view formatted:
```bash
# Pretty print logs
npm install -g pino-pretty
cat logs/server.log | pino-pretty
```

For more logging options, check `.claude/instructions.md` section "Monitoring & Observability"
