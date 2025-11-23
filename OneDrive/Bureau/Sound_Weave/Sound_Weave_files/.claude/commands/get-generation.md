# Get Generation Details

Retrieve details of a specific music generation by ID.

**Example:**
```bash
curl http://localhost:3000/api/550e8400-e29b-41d4-a716-446655440000
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "completed",
    "prompt": "uplifting electronic 120bpm driving bass",
    "duration": 15,
    "model": "large",
    "audioUrl": "https://replicate.com/...",
    "replicateId": "uuid-from-replicate",
    "localFile": "550e8400-e29b-41d4-a716-446655440000.wav",
    "createdAt": "2025-11-23T15:42:16.503Z",
    "downloadedAt": "2025-11-23T15:44:20.000Z",
    "metadata": {
      "promptLength": 38,
      "modelVariant": "large",
      "inputTokens": 10
    }
  }
}
```

---

## 📋 Status Values

### Processing
- `processing` - Generation is in progress
- Check back in 30-90 seconds depending on model

### Completed
- `completed` - Generation finished successfully
- Ready to download with `/api/:id/download`

### Failed
- `failed` - Generation encountered an error
- Check error details in response

---

## 💡 Common Use Cases

### Check if Generation is Ready
```bash
curl http://localhost:3000/api/{id} | jq '.data.status'

# Returns: "processing" or "completed" or "failed"
```

### Get All Information About a Generation
```bash
curl http://localhost:3000/api/{id} | jq '.data'
```

### Download When Ready
```bash
# Get status
STATUS=$(curl -s http://localhost:3000/api/{id} | jq -r '.data.status')

# If completed, download
if [ "$STATUS" = "completed" ]; then
  curl http://localhost:3000/api/{id}/download -o music.wav
fi
```

### Get Creation Time
```bash
curl http://localhost:3000/api/{id} | jq '.data.createdAt'
```

### Get Audio URL
```bash
curl http://localhost:3000/api/{id} | jq '.data.audioUrl'
```

---

## 🔍 Find Generation IDs

List all generations to find IDs:
```bash
curl http://localhost:3000/api/list | jq '.data[].id'
```

Or use `/list-generations` command for more options.

---

## ❌ Error Responses

### Generation Not Found (404)
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Generation not found"
  }
}
```

### Invalid ID Format (400)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid generation ID format"
  }
}
```

---

## ⏱️ Polling for Completion

```bash
#!/bin/bash
# Poll until generation is complete

ID=$1
TIMEOUT=300  # 5 minutes

START=$(date +%s)
while true; do
  STATUS=$(curl -s http://localhost:3000/api/$ID | jq -r '.data.status')

  if [ "$STATUS" = "completed" ]; then
    echo "Generation completed!"
    curl http://localhost:3000/api/$ID/download -o music.wav
    break
  elif [ "$STATUS" = "failed" ]; then
    echo "Generation failed!"
    break
  fi

  ELAPSED=$(($(date +%s) - START))
  if [ $ELAPSED -gt $TIMEOUT ]; then
    echo "Timeout!"
    break
  fi

  echo "Status: $STATUS... waiting..."
  sleep 5
done
```

Save as `wait-for-generation.sh` and use:
```bash
chmod +x wait-for-generation.sh
./wait-for-generation.sh 550e8400-e29b-41d4-a716-446655440000
```
