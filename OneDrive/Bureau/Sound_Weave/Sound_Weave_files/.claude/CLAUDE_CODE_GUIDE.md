# Claude Code - SoundWeave Development Guide

## 🚀 Quick Start

**SoundWeave** - Production-ready alternative to Udio with full download control over AI-generated music using Meta's MusicGen.

### 1. First Time Setup
```bash
cd /c/Users/diase/OneDrive/Bureau/Sound_Weave/Sound_Weave_files

# Already done, but if needed:
npm install

# Server is already running on port 3000
# Check with /test-health command
```

### 2. Using Claude Code Commands

Claude Code commands are available as slash commands `/command-name`:

| Command | Purpose |
|---------|---------|
| `/start-server` | Start the Express API server |
| `/test-health` | Check if API is healthy |
| `/generate-music` | Create music generation |
| `/list-generations` | List all generations |
| `/get-generation` | Get details of specific generation |
| `/view-logs` | Check server logs |

### 3. Development Workflow

```
1. Read instructions: .claude/instructions.md
2. View project info: .claude/project.json
3. Use slash commands to test API
4. Edit code in src/ or cli/
5. Save file (auto-formats via hooks)
6. Test changes
7. Commit with meaningful message
8. Push to GitHub
```

---

## 📚 Documentation Structure

### Core Documentation
- **`.claude/instructions.md`** - Complete project guide (comprehensive)
- **`.claude/project.json`** - Project metadata and structure
- **`ARCHITECTURE.md`** - System architecture overview
- **`ARCHITECTURE_VERIFICATION.md`** - Verification report
- **`ARCHITECTURE_DIAGRAMS.txt`** - Visual architecture flows

### Quick Reference
- **`.env.example`** - Environment template
- **`package.json`** - Dependencies and scripts

---

## 🎯 Common Tasks

### Task: Generate Music
```bash
# Use the /generate-music command for examples
# Or manually:
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "uplifting electronic music",
    "duration": 15,
    "model": "large"
  }'
```

### Task: Check Generation Status
```bash
# Get a generation ID from /list-generations
# Then use:
curl http://localhost:3000/api/{generation_id}

# Or use /get-generation command for details
```

### Task: Add New API Endpoint

1. **Open** `src/api/routes.js`
2. **Add** route handler function:
   ```javascript
   router.get('/api/new-endpoint', async (req, res) => {
     try {
       // Your logic here
       return res.json(createSuccessResponse(data));
     } catch (error) {
       return res.status(500).json(createErrorResponse('ERROR_CODE', error.message));
     }
   });
   ```
3. **Test** with curl
4. **Commit** with `feat: Add new endpoint`
5. **Push** to GitHub

### Task: Modify Service Logic

1. **Open** `src/services/musicgen.service.js` or `storage.service.js`
2. **Edit** the method you need to change
3. **Save** (auto-formats)
4. **Test** the endpoint using the API
5. **Commit** with `fix: Update service logic`
6. **Push** to GitHub

### Task: Update Configuration

1. **Open** `.env` or `src/config/environment.js`
2. **Make changes**
3. **Restart** server if needed (use `/start-server`)
4. **Test** with health check (use `/test-health`)

---

## 🔐 Security Reminders

### Do's ✅
- ✅ Keep `.env` in `.gitignore` (it already is)
- ✅ Use environment variables for secrets
- ✅ Validate all user input
- ✅ Log errors but NOT sensitive data
- ✅ Use try-catch for async operations
- ✅ Return structured error responses

### Don'ts ❌
- ❌ Never commit `.env` files
- ❌ Never log API tokens or passwords
- ❌ Never skip input validation
- ❌ Never expose error stack traces to users
- ❌ Never hardcode secrets in code

---

## 📁 File Organization

### Files to Edit
- `src/index.js` - Server setup
- `src/api/routes.js` - API endpoints
- `src/services/*.js` - Business logic
- `src/utils/validation.js` - Validation rules
- `cli/musicgen-cli.js` - CLI commands
- `src/config/environment.js` - Configuration

### Files to NOT Edit (Generated/Config)
- `.claude/*` - Configuration (edit only if extending)
- `node_modules/` - Dependencies
- `.git/` - Git history
- `package.json` - Only for adding dependencies
- `.env` - Personal config (never commit)

### Files to READ (Documentation)
- `ARCHITECTURE.md` - How system works
- `ARCHITECTURE_VERIFICATION.md` - What was verified
- `README.md` - Project overview
- `.claude/instructions.md` - Complete guide

---

## 🐛 Debugging Tips

### Server Won't Start
```bash
# Check if port is in use
lsof -i :3000
# Kill if needed
kill -9 <PID>
# Restart
npm start
```

### API Returns 500 Error
```bash
# Check server logs (use /view-logs)
# Look for detailed error message
# Common causes:
# - REPLICATE_API_TOKEN missing
# - Invalid input validation
# - File system permission issue
```

### Rate Limiting Active
```bash
# If getting 429 errors, wait 1 minute
# Or check rate limit config in .env:
RATE_LIMIT_MAX_REQUESTS=10
RATE_LIMIT_WINDOW=60000
```

### Storage Issues
```bash
# Check if /data exists
ls -la ./data

# Check metadata.json validity
cat ./data/metadata.json | jq

# Check disk space
df -h
```

---

## 🔄 Git Workflow

### Before Committing
```bash
# Changes will auto-format when saved
# Just ensure your changes are complete

# Stage changes
git add .

# Commit with message
git commit -m "type: description"

# Types: feat, fix, docs, refactor, test, style, perf, chore
```

### Examples
```bash
git commit -m "feat: Add batch generation endpoint"
git commit -m "fix: Handle rate limit errors correctly"
git commit -m "docs: Update API documentation"
git commit -m "refactor: Simplify validation logic"
```

### After Committing
```bash
# Push to GitHub
git push origin main
```

---

## 📊 Monitoring

### Check Server Health
```bash
# Use /test-health command
# Or manually:
curl -X POST http://localhost:3000/api/health
```

### View Generation Statistics
```bash
# Use /list-generations command with limit=1000
# Or manually:
curl "http://localhost:3000/api/list?limit=1000" | jq '.pagination'
```

### Monitor API Performance
```bash
# Watch logs for response times
# Check generation times per model
# Monitor storage usage

# From CLI:
node cli/musicgen-cli.js stats
```

---

## 🎓 Learning Resources

### Understand the Architecture
1. Read `ARCHITECTURE.md` (overview)
2. Check `ARCHITECTURE_DIAGRAMS.txt` (flows)
3. Review `ARCHITECTURE_VERIFICATION.md` (what's verified)

### Learn the Code
1. Start with `src/index.js` (entry point)
2. Review `src/api/routes.js` (endpoints)
3. Study `src/services/musicgen.service.js` (API integration)
4. Check `src/services/storage.service.js` (file management)

### Test the API
1. Use `/test-health` to check status
2. Use `/generate-music` to create generation
3. Use `/list-generations` to view results
4. Use `/get-generation` to check status

### Extend the Project
1. Add new routes in `src/api/routes.js`
2. Add new methods to services as needed
3. Update validation if needed
4. Write CLI commands if useful

---

## 🚀 Deployment Checklist

Before deploying to production:

- [ ] All tests pass
- [ ] Environment variables configured
- [ ] Rate limiting set appropriately
- [ ] CORS origin updated for production
- [ ] Security headers enabled (Helmet)
- [ ] Logging level set to "error" in production
- [ ] Error messages sanitized (no stack traces)
- [ ] API token stored securely
- [ ] Backup strategy for /data directory
- [ ] Monitoring and alerting configured

---

## 💡 Pro Tips

### Tip 1: Use Slash Commands
Slash commands provide quick access to common operations:
```
/start-server      # Always start with this
/test-health       # Check API is ready
/generate-music    # See API example
/list-generations  # View results
```

### Tip 2: Save Time with Auto-Formatting
Files auto-format on save (configured in hooks.json):
- No manual formatting needed
- Code stays consistent
- Linting errors fixed automatically

### Tip 3: Use jq for JSON Processing
```bash
# Pretty print JSON
curl http://localhost:3000/api/list | jq

# Extract specific field
curl http://localhost:3000/api/list | jq '.data[0].id'

# Count items
curl http://localhost:3000/api/list | jq '.data | length'
```

### Tip 4: Create Shell Aliases
```bash
# Add to ~/.bashrc or ~/.zshrc
alias sw='cd /c/Users/diase/OneDrive/Bureau/Sound_Weave/Sound_Weave_files'
alias sw-api='curl http://localhost:3000/api/health'
alias sw-list='curl http://localhost:3000/api/list'

# Then use:
sw          # Go to project
sw-api      # Check health
sw-list     # List generations
```

### Tip 5: Keep .claude Updated
When you make significant changes:
- Update `.claude/instructions.md` with new info
- Update `.claude/project.json` if structure changes
- Commit these documentation updates

---

## 📞 Getting Help

### For SoundWeave Specific Issues
1. Check `.claude/instructions.md` - Complete reference
2. Review `ARCHITECTURE.md` - How things work
3. Check error logs - Use `/view-logs`
4. Test with `/test-health` - Verify API works

### For Code Issues
1. Check the relevant service file
2. Review validation rules
3. Check error handling
4. Look at similar endpoints for patterns

### For Configuration Issues
1. Check `.env` file
2. Review `src/config/environment.js`
3. Verify values are correct
4. Restart server if changed

---

## 🎉 You're Ready!

You now have:
- ✅ Fully configured Claude Code environment
- ✅ 6 slash commands for quick operations
- ✅ Comprehensive documentation
- ✅ Auto-formatting and linting
- ✅ Running API server on port 3000
- ✅ GitHub repository for version control

**Start developing!** Use the slash commands to explore the API, make changes to the code, and commit your work. 🚀

---

**Last Updated:** 2025-11-23
**Version:** 1.0.0
**Status:** Ready for Development
