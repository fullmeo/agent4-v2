# List Generations

List all music generations with pagination and filtering options.

**Basic: List All Generations**
```bash
curl http://localhost:3000/api/list
```

**With Pagination**
```bash
curl "http://localhost:3000/api/list?page=1&limit=10"
```

**Sort by Creation Date (Newest First)**
```bash
curl "http://localhost:3000/api/list?sort=-createdAt"
```

**Sort by Creation Date (Oldest First)**
```bash
curl "http://localhost:3000/api/list?sort=createdAt"
```

---

## 📊 Response Format

```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "completed",
      "prompt": "uplifting electronic 120bpm",
      "duration": 15,
      "model": "large",
      "audioUrl": "https://replicate.com/...",
      "localFile": "550e8400-e29b-41d4-a716-446655440000.wav",
      "createdAt": "2025-11-23T15:42:16.503Z",
      "downloadedAt": "2025-11-23T15:44:20.000Z",
      "metadata": {
        "promptLength": 25,
        "modelVariant": "large",
        "inputTokens": 7
      }
    },
    ...
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "pages": 5
  }
}
```

---

## 🔍 Query Parameters

### page
- **Type**: Number
- **Default**: 1
- **Example**: `?page=2`

### limit
- **Type**: Number
- **Default**: 10
- **Example**: `?limit=20`

### sort
- **Type**: String
- **Options**:
  - `createdAt` (oldest first)
  - `-createdAt` (newest first)
  - `status`
  - `duration`
- **Example**: `?sort=-createdAt`

---

## 💡 Common Use Cases

### Get Latest 20 Generations
```bash
curl "http://localhost:3000/api/list?page=1&limit=20&sort=-createdAt"
```

### Get Second Page (10 items)
```bash
curl "http://localhost:3000/api/list?page=2"
```

### Get All Generations for Backup
```bash
curl "http://localhost:3000/api/list?limit=1000" | jq '.data' > backup.json
```

### Find Total Count
```bash
curl "http://localhost:3000/api/list?page=1&limit=1" | jq '.pagination.total'
```

---

## 📂 Storage Location

All generated music files are stored in:
```
./data/generations/
├── {uuid}.wav
├── {uuid}.wav
└── ...

./data/metadata.json (index)
```

You can directly access files in the file system.
