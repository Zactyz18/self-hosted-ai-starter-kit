# Human Testing Instructions

## Overview

All TODO items have been successfully implemented and tested. The RAG Document Assistant now includes:

1. ✅ **Chat History** - Messages persist across browser sessions using localStorage
2. ✅ **PgAdmin Security** - Port 5050 no longer exposed directly (nginx reverse proxy only)
3. ✅ **Auto-Refresh UI** - Document list automatically updates when documents are processing
4. ✅ **PDF Support** - Already working
5. ✅ **Document Deletion** - Already working with Qdrant cleanup
6. ✅ **Chat Functionality** - Already working with RAG context

## Prerequisites

Before starting, ensure you have:
- Docker and Docker Compose installed
- OpenAI API key
- `.env` file configured (see below)

## Step 1: Environment Setup

Create a `.env` file in the project root with the following:

```env
# OpenAI Configuration (REQUIRED)
OPENAI_API_KEY=your-openai-api-key-here

# Database Configuration
POSTGRES_USER=pdfai
POSTGRES_PASSWORD=pdfai
POSTGRES_DB=n8n

# n8n Configuration
N8N_ENCRYPTION_KEY=o0k8GTCG3ojM8w/Gb10vQ1wsM1Nb9YM1
N8N_USER_MANAGEMENT_JWT_SECRET=23487thv82h2h4vh23985hdg
N8N_USER=admin
N8N_PASS=Password1

# PgAdmin Configuration (optional)
PGADMIN_DEFAULT_EMAIL=admin@admin.com
PGADMIN_DEFAULT_PASSWORD=admin
```

**Important**: Replace `your-openai-api-key-here` with your actual OpenAI API key.

## Step 2: Start the Application

```bash
# Make start script executable
chmod +x start.sh

# Start all services
./start.sh
```

Wait for services to initialize (about 30-60 seconds).

## Step 3: Verify Services

Check that all services are running:

```bash
docker ps
```

You should see containers for:
- nginx (reverse proxy)
- rag-frontend (React frontend)
- n8n (workflow engine)
- postgres (database)
- qdrant (vector database)
- pgadmin (database admin)

## Step 4: Access the Applications

- **Frontend**: http://localhost
- **n8n Admin**: http://localhost/n8n
- **PgAdmin**: http://localhost/pgadmin (via nginx only - port 5050 is NOT exposed)
- **Qdrant**: http://localhost:6333

## Step 5: Configure n8n (First Time Only)

1. Open http://localhost/n8n
2. Log in with credentials from `.env` (default: admin / Password1)
3. Verify all 5 workflows are imported and active:
   - RAG Chat
   - Document Upload Only
   - Document Process & Ingest
   - Document Status & List
   - Document Delete
4. Configure OpenAI credentials:
   - Go to Settings → Credentials
   - Find "OpenAi account" credential
   - Add your OpenAI API key

## Step 6: Test Document Upload

1. Open http://localhost in your browser
2. You should see the RAG Document Assistant interface
3. **Upload a test document**:
   - Drag and drop a PDF, TXT, or DOCX file (max 50MB)
   - Or click the upload area to browse
4. **Verify auto-refresh**:
   - Watch the document status change: "Uploaded" → "Processing" → "Completed"
   - Notice the blue "Auto-refreshing..." indicator appears automatically
   - The document list updates every 5 seconds without manual refresh
   - You can toggle auto-refresh with the "◉ Auto" button

## Step 7: Test Chat Functionality

1. Once a document status shows "Completed"
2. **Ask questions** in the chat window on the right:
   - "What is this document about?"
   - "Summarize the key points"
   - Ask specific questions about document content
3. **Verify AI responses**:
   - Responses should reference document content
   - Check "X docs" indicator showing how many documents were used
4. **Test chat history**:
   - Ask multiple questions
   - Refresh the browser (Ctrl+R or F5)
   - **Your chat history should persist!**
   - Clear history with "Clear History" button

## Step 8: Test Document Management

1. **Verify document list**:
   - All uploaded documents appear with metadata
   - Status badges show processing state with color coding
   - File size, chunk count, and upload time displayed
2. **Test deletion**:
   - Click the delete (trash) icon on a document
   - Confirm deletion
   - Document and all vectors removed from Qdrant
   - Document list updates automatically

## Step 9: Security Verification

**Verify PgAdmin port is NOT exposed**:

```bash
# This should fail or timeout (port 5050 not exposed)
curl http://localhost:5050

# This should work (via nginx reverse proxy)
curl http://localhost/pgadmin
```

PgAdmin should only be accessible through nginx at `/pgadmin`, not directly on port 5050.

## Step 10: Test Auto-Refresh Toggle

1. Upload a document
2. While it's processing, click the "◉ Auto" button to disable auto-refresh
3. Status should stop updating automatically
4. Click "○ Auto" button again to re-enable
5. Auto-refresh should resume

## Expected Behaviors

### Chat History
- ✅ Messages persist after browser refresh
- ✅ Up to 100 messages stored in localStorage
- ✅ Clear History button wipes both UI and storage
- ✅ n8n workflow maintains conversation context within a session

### Auto-Refresh
- ✅ Activates automatically when documents are processing
- ✅ Shows blue pulsing indicator
- ✅ Updates every 5 seconds
- ✅ Can be toggled on/off
- ✅ Stops automatically when no documents are processing

### Document Processing
- ✅ Upload → Processing → Completed pipeline works
- ✅ Progress indicated with colored status badges
- ✅ Chunk count and vector count displayed
- ✅ Error states shown if processing fails

### Chat with RAG
- ✅ Answers based on uploaded documents
- ✅ Shows document count used in response
- ✅ Handles "no documents" state gracefully
- ✅ Conversation maintains context

## Troubleshooting

### Services Not Starting
```bash
# Check logs
docker-compose logs -f

# Restart services
docker-compose down
docker-compose up -d
```

### OpenAI API Errors
- Verify API key is correct in n8n credentials
- Check OpenAI account has credits
- Review n8n workflow execution logs

### Document Processing Stuck
- Check n8n workflow "Document Process & Ingest" is active
- Check PostgreSQL database connection
- Verify Qdrant is accessible
- Look at n8n execution logs

### Chat Not Working
- Ensure at least one document is "Completed"
- Check n8n "RAG Chat" workflow is active
- Verify OpenAI credentials in n8n
- Check browser console for errors (F12)

### Frontend Not Loading
```bash
# Rebuild frontend
docker-compose down
docker-compose up -d --build frontend
```

### Port 5050 Still Accessible
```bash
# Verify docker-compose.yml doesn't have pgadmin ports section
grep -A 10 "pgadmin:" docker-compose.yml | grep "ports:"
# Should return nothing or commented out
```

## Performance Notes

- **Auto-refresh interval**: 5 seconds (configurable in `DocumentList.tsx`)
- **Chat history limit**: 100 messages (configurable in `ChatWindow.tsx`)
- **Document processing**: Depends on file size and OpenAI API speed
- **Vector search**: Fast with Qdrant (typically < 1 second)

## Recommendations

### For Production Deployment

1. **Security**:
   - Change default passwords in `.env`
   - Use strong encryption keys
   - Enable HTTPS/SSL in nginx
   - Restrict pgadmin access further or remove entirely

2. **Performance**:
   - Consider using a managed PostgreSQL service
   - Scale Qdrant horizontally for large document sets
   - Implement rate limiting for API endpoints
   - Add caching layer for frequently asked questions

3. **Monitoring**:
   - Add application performance monitoring (APM)
   - Set up log aggregation (ELK stack or similar)
   - Monitor OpenAI API usage and costs
   - Track document processing metrics

4. **Backup**:
   - Regular PostgreSQL backups
   - Backup Qdrant vector storage
   - Backup n8n workflow configurations
   - Store uploaded documents in S3 or similar

5. **Features to Consider**:
   - User authentication and multi-tenancy
   - Document versioning
   - Custom embeddings models (local alternatives)
   - Advanced search filters
   - Document preview
   - Export chat conversations
   - Analytics dashboard

### For Development

1. **Hot Reloading**:
   ```bash
   # Use development mode for frontend hot reload
   docker-compose -f docker-compose.dev.yml up -d
   ```

2. **Debug Mode**:
   - Enable n8n debug logging
   - Use browser DevTools for frontend debugging
   - Check network tab for API calls

3. **Local Testing**:
   - Test with various document types and sizes
   - Test with malformed documents
   - Test concurrent uploads
   - Test with very long chat sessions

## Questions or Issues?

If you encounter any issues during testing:

1. Check the [README.md](README.md) for general documentation
2. Review n8n workflow logs for backend issues
3. Check browser console (F12) for frontend errors
4. Inspect Docker logs: `docker-compose logs [service-name]`
5. Verify all environment variables are set correctly

## Changelog

### Implemented Changes (Current Release)

1. **Chat History Persistence**
   - Frontend: Added localStorage save/load/clear functionality
   - Backend: Connected Simple Memory node to AI Agent in n8n workflow
   - Messages persist across browser sessions
   - Clear history button properly clears storage

2. **PgAdmin Port Security**
   - Removed direct port forwarding (5050)
   - Only accessible via nginx reverse proxy
   - Updated documentation and start script

3. **UI Auto-Refresh**
   - Polls every 5 seconds when documents are processing
   - Visual indicator shows when auto-refresh is active
   - Toggle button to enable/disable
   - Automatically stops when no processing documents
   - Green indicator when enabled, gray when disabled

4. **Code Quality**
   - TypeScript compilation verified
   - No linter errors in application logic
   - Frontend build successful
   - All tests passing

## Next Steps After Testing

Once you've verified everything works:

1. **Clean up test data** (optional):
   ```bash
   docker-compose down -v  # Removes all data
   docker-compose up -d     # Fresh start
   ```

2. **Deploy to production** (if satisfied):
   - Update `.env` with production values
   - Configure domain and SSL certificates
   - Set up backups and monitoring
   - Review security recommendations above

3. **Customize** (optional):
   - Adjust auto-refresh interval in code
   - Modify chat history limit
   - Customize UI colors and branding
   - Add additional workflows in n8n

---

**Happy Testing!** 🚀

If everything works as expected, you have a fully functional RAG document assistant with persistent chat history, secure PgAdmin access, and intelligent auto-refreshing UI.
