# SoundWeave - Claude Code Instructions

## 🎵 Project Overview

**SoundWeave** is a production-ready **alternative to Udio** - AI Music Generation API built with Node.js and Express.js, featuring Meta's MusicGen via Replicate API with full download control and local storage.

### Quick Facts
- **Type**: REST API + CLI Tool
- **Alternative to**: Udio (with unrestricted downloads)
- **Stack**: Node.js 18+, Express.js 4.18
- **AI Model**: Meta's MusicGen (small, medium, large)
- **External API**: Replicate (replicate.com)
- **Storage**: Local filesystem (/data) - full control
- **Port**: 3000
- **Status**: ✅ Production Ready

---

## 📁 Project Architecture

```
src/
├── index.js                      Main server & middleware setup
├── api/
│   └── routes.js                REST API endpoints (7 routes)
├── services/
│   ├── musicgen.service.js      Generation logic + Replicate API
│   └── storage.service.js       File management + metadata
├── utils/
│   └── validation.js            Input validation + error responses
└── config/
    └── environment.js            Configuration management

cli/
└── musicgen-cli.js              Command-line interface

.env                             Environment variables (NEVER commit)
.env.example                     Template for .env
package.json                     Dependencies & scripts
```

---

## 🔐 Configuration

### Environment Variables (Required)
```
REPLICATE_API_TOKEN=r8_YOUR_TOKEN_HERE    # Get from https://replicate.com
NODE_ENV=development                       # development|production
PORT=3000                                  # Server port
STORAGE_PATH=./data                       # Data directory
```

### Optional Variables
```
MAX_PROMPT_LENGTH=500              # Max prompt characters (default: 500)
MAX_GENERATION_DURATION=30         # Max duration in seconds (default: 30)
RATE_LIMIT_MAX_REQUESTS=10         # Requests per minute (default: 10)
RATE_LIMIT_WINDOW=60000            # Rate limit window in ms (default: 60000)
LOG_LEVEL=info                     # Logging level: debug|info|warn|error
CORS_ORIGIN=http://localhost:3000  # CORS allowed origin
```

### Important Notes
- ✅ `.env` is in `.gitignore` (secrets safe)
- ✅ `.env.example` serves as template
- ✅ Never commit actual `.env` file
- ✅ API token required for Replicate integration

---

## 🎯 REST API Endpoints

### Music Generation
```
POST /api/generate
Body: {
  prompt: "uplifting orchestral music with strings",  // 10-500 chars
  duration: 15,                                        // 5-30 seconds
  model: "large"                                       // small|medium|large
}
Response: {
  success: true,
  data: {
    id: "uuid",
    status: "completed",
    prompt: "...",
    audioUrl: "http://...",
    createdAt: "ISO timestamp"
  }
}
```

### List Generations
```
GET /api/list?page=1&limit=10&sort=-createdAt
Response: {
  success: true,
  data: [...generations],
  pagination: {page, limit, total}
}
```

### Get Details
```
GET /api/:id
Response: {
  success: true,
  data: {generation details}
}
```

### Download Audio
```
GET /api/:id/download
Returns: WAV audio file
```

### Delete Generation
```
DELETE /api/:id
Response: {success: true}
```

### Model Information
```
GET /api/models
Response: {
  success: true,
  data: {
    available: ["small", "medium", "large"],
    limits: {maxPrompt: 500, maxDuration: 30, ...}
  }
}
```

### Health Check
```
POST /api/health
Response: {
  success: true,
  status: "ok",
  uptime: 1234.5,
  timestamp: "ISO timestamp"
}
```

---

## 🛠️ CLI Commands

### Generate Music
```bash
node cli/musicgen-cli.js generate \
  --prompt "uplifting electronic 120bpm" \
  --duration 15 \
  --model large
```

### List Generations
```bash
node cli/musicgen-cli.js list [--sort createdAt] [--limit 10]
```

### Get Details
```bash
node cli/musicgen-cli.js get <id>
```

### Delete Generation
```bash
node cli/musicgen-cli.js delete <id>
```

### Show Statistics
```bash
node cli/musicgen-cli.js stats
```

### List Models
```bash
node cli/musicgen-cli.js models
```

---

## 🚀 Development Workflow

### Starting Development
```bash
# Terminal 1: Start server (already running on port 3000)
npm start

# Terminal 2: Make changes and test
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt":"ambient music","duration":10,"model":"small"}'
```

### Making Changes
1. Edit files in `src/` directory
2. Server will reload (if using nodemon with npm run dev)
3. Test endpoints with curl or CLI
4. Check logs in terminal for errors

### Testing
```bash
# Health check
curl http://localhost:3000/api/health

# List generations
curl http://localhost:3000/api/list

# Get specific generation
curl http://localhost:3000/api/{id}
```

### Committing Code
```bash
# Follow conventional commits
git add .
git commit -m "feat: Add new feature
git commit -m "fix: Bug in validation"
git commit -m "docs: Update README"
git commit -m "refactor: Clean up service code"
```

---

## 📊 Service Architecture

### MusicGenService
**Responsibilities**: Music generation via Replicate API

**Key Methods**:
```javascript
validateGenerationParams(params)    // Validate input
generate(params)                    // Main generation method
createPrediction(input, model)      // Create Replicate prediction
pollPrediction(id, generationId)    // Poll for completion
getModelInfo()                      // Get available models
```

**Features**:
- ✅ Input validation (prompt, duration, model)
- ✅ Replicate API integration
- ✅ Exponential backoff polling (1s → 2s → 4s)
- ✅ Timeout handling (120 seconds)
- ✅ Retry logic (max 3 attempts)

### StorageService
**Responsibilities**: File management and metadata persistence

**Key Methods**:
```javascript
downloadAudio(id, url)              // Download from Replicate
saveMetadata(generation)            // Save generation metadata
loadMetadata()                      // Load all metadata
getMetadata(id)                     // Get specific generation
list(options)                       // List with pagination
delete(id)                          // Delete generation
getStats()                          // Get storage statistics
```

**Storage Structure**:
```
/data/
├── generations/
│   ├── {uuid}.wav                 # Audio files (2-3MB each)
│   ├── {uuid}.wav
│   └── ...
└── metadata.json                   # Index file (~1KB)
```

---

## 🔒 Security & Best Practices

### Input Validation
```javascript
✅ Prompt: 10-500 characters
✅ Duration: 5-30 seconds
✅ Model: white-list validation (small|medium|large)
✅ All inputs validated before processing
```

### API Security
```javascript
✅ Rate limiting: 10 requests/minute
✅ CORS: localhost:3000 only
✅ Helmet: Security headers enabled
✅ Error masking: No stack traces in production
```

### Data Security
```javascript
✅ API token: Environment variable only
✅ No credential logging
✅ File permissions: Managed by Node.js
✅ Timeout protection: Max 120 seconds
```

### Development Rules
- ✅ NEVER commit `.env` files
- ✅ NEVER log sensitive data
- ✅ ALWAYS validate user input
- ✅ ALWAYS use try-catch for async operations
- ✅ ALWAYS use structured error responses

---

## 🎯 Error Handling

### Error Codes
```
VALIDATION_ERROR (400)    // Invalid input
AUTH_ERROR (401)          // Invalid API token
RATE_LIMIT_ERROR (429)    // Too many requests
TIMEOUT_ERROR (504)       // Generation timeout
NOT_FOUND (404)           // Generation not found
GENERATION_ERROR (500)    // Replicate API error
```

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Prompt must be 10-500 characters",
    "details": ["Prompt is too short"]
  }
}
```

---

## 📈 Performance Metrics

### Generation Time
- Small model: 30-45 seconds
- Medium model: 45-60 seconds
- Large model: 60-90 seconds

### Storage
- Per generation: ~2-3MB (10 seconds audio)
- Per metadata: ~1KB
- Max file size: 50MB

### API Response Time
- Validation: <10ms
- List/Filter: <100ms
- Health check: <5ms
- Download: Network dependent

---

## 🔗 Integration Points

### With Other Systems
```javascript
// Ut Queant Laxis (Vocal Analysis)
const prompt = await utQueantLaxis.analyze(audioFile);
const result = await soundweave.generate(prompt);

// NeuralMix (DJ Platform)
const tracks = await soundweave.batch(prompts);
const mix = await neuralmix.blend(tracks);

// ButterFiles (File Management)
const metadata = await soundweave.list();
await butterfiles.organize(metadata);
```

---

## 📚 Dependencies

### Core
- `express` - Web framework
- `axios` - HTTP client
- `dotenv` - Environment variables
- `uuid` - ID generation

### Validation & Security
- `joi` - Schema validation
- `cors` - CORS middleware
- `helmet` - Security headers
- `express-rate-limit` - Rate limiting

### Logging
- `pino` - Structured logging
- `pino-pretty` - Log formatting
- `pino-http` - HTTP logging

### CLI
- `yargs` - Command-line argument parsing

---

## 🐛 Troubleshooting

### Server won't start
```bash
# Check if port 3000 is in use
lsof -i :3000
# or
netstat -ano | findstr :3000

# Kill process if needed
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

### Generation fails
```
1. Check REPLICATE_API_TOKEN in .env
2. Verify token has valid credits
3. Check prompt length (10-500 chars)
4. Check duration (5-30 seconds)
5. Check logs for detailed error message
```

### Storage issues
```bash
# Check if /data directory exists
ls -la ./data

# Check if metadata.json is valid JSON
cat ./data/metadata.json | jq

# Check disk space
df -h
```

### Rate limiting
```
If getting 429 errors:
1. Wait 1 minute (default rate limit window)
2. Or increase RATE_LIMIT_MAX_REQUESTS in .env
3. Or increase RATE_LIMIT_WINDOW in .env
```

---

## 📖 Useful Resources

- **Replicate API**: https://replicate.com/meta/musicgen
- **Express.js**: https://expressjs.com/
- **Node.js**: https://nodejs.org/docs/
- **Joi Validation**: https://joi.dev/
- **Pino Logging**: https://getpino.io/

---

## 🎓 Learning Path

1. **Understand Architecture**
   - Read ARCHITECTURE.md
   - Review ARCHITECTURE_VERIFICATION.md
   - Check ARCHITECTURE_DIAGRAMS.txt

2. **Learn the Code**
   - Start with src/index.js (main server)
   - Read src/api/routes.js (endpoints)
   - Study src/services/ (business logic)

3. **Test the API**
   - Use /test-health command
   - Try /generate-music command
   - Explore /list-generations

4. **Extend the Project**
   - Add new endpoints in routes.js
   - Extend services as needed
   - Keep error handling consistent

---

## 🚀 Next Steps

### Short Term
- [ ] Test all API endpoints
- [ ] Generate some music samples
- [ ] Verify storage structure
- [ ] Test rate limiting

### Medium Term
- [ ] Add batch generation
- [ ] Implement caching
- [ ] Add database for metadata
- [ ] Create web UI

### Long Term
- [ ] Multi-model support
- [ ] Advanced filtering
- [ ] User authentication
- [ ] Subscription management

---

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review error logs in server output
3. Check GitHub issues/discussions
4. Review documentation files

---

**Version**: 1.0.0
**Last Updated**: 2025-11-23
**Status**: ✅ Production Ready
