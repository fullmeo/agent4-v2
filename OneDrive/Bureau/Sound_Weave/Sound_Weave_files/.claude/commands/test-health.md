# Test API Health

Check if the SoundWeave API is running and healthy.

```bash
curl -X POST http://localhost:3000/api/health \
  -H "Content-Type: application/json"
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "status": "ok",
  "uptime": 1234.567,
  "timestamp": "2025-11-23T15:42:16.503Z"
}
```

**Troubleshooting:**
- If connection refused: Server is not running. Use `/start-server`
- If 500 error: Check server logs for detailed error message
- If timeout: Check .env configuration
