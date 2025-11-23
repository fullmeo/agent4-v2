# Generate Music

Create a new music generation using the Replicate API.

**Example: Uplifting Electronic Music**
```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "uplifting electronic 120bpm driving bass",
    "duration": 15,
    "model": "large"
  }'
```

**Response (202 Accepted):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "processing",
    "prompt": "uplifting electronic 120bpm driving bass",
    "duration": 15,
    "model": "large",
    "createdAt": "2025-11-23T15:42:16.503Z"
  }
}
```

---

## 📝 Parameters

### prompt (Required)
- **Type**: String
- **Length**: 10-500 characters
- **Example**: "ambient orchestral music with strings and piano"
- **Tips**:
  - Be descriptive (style, tempo, instruments)
  - Include mood/energy level
  - Mention BPM if desired

### duration (Required)
- **Type**: Number
- **Range**: 5-30 seconds
- **Default**: 10
- **Example**: 15

### model (Optional)
- **Type**: String
- **Options**: "small" | "medium" | "large"
- **Default**: "small"
- **Speed**: small (30-45s) → medium (45-60s) → large (60-90s)

---

## 🎨 Prompt Examples

### Electronic
```
"energetic electronic dance music 128bpm with synth bass"
"chill synthwave 90bpm with dreamy pads"
"industrial techno 130bpm dark and aggressive"
```

### Classical
```
"uplifting orchestral music with strings and horn sections"
"peaceful piano solo with gentle string accompaniment"
"grand symphonic arrangement with dramatic crescendo"
```

### Jazz
```
"smooth jazz trio with upright bass and brushed drums"
"bebop style with saxophone lead and piano comping"
"cool jazz with walking bass and soft brushes"
```

### Ambient
```
"meditative ambient soundscape with distant strings"
"atmospheric cinematic music with pad synths"
"relaxing lofi beats with vinyl crackle"
```

### Hip-Hop/Rap
```
"boom bap beat with heavy 808 bass 90bpm"
"trap beat with hi-hat rolls and snare 140bpm"
"old school hip-hop beat 95bpm"
```

---

## ⏱️ Generation Time Expectations

- **Small model**: 30-45 seconds
- **Medium model**: 45-60 seconds
- **Large model**: 60-90 seconds

Total time = Generation time + Download + Processing ≈ 1-2 minutes

---

## 🔄 Check Generation Status

After generating, you can check the status:

```bash
curl http://localhost:3000/api/{generation_id}
```

The generation will be in one of these states:
- `processing` - Still generating
- `completed` - Ready to download
- `failed` - Error occurred

---

## 💾 Download Generated Audio

Once status is `completed`:

```bash
curl http://localhost:3000/api/{generation_id}/download \
  -o my-music.wav
```

Audio files are automatically stored in `/data/generations/`
