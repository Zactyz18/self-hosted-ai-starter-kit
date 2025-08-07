# N8N Multi-Tenant Workflow Changes

This document describes the changes needed to make your n8n workflows multi-tenant (user-aware) to work with the new Next.js authentication system.

## Overview

The Next.js authentication system is now working, but the API routes need to be updated to integrate with n8n and pass user_id. The Next.js Backend-for-Frontend (BFF) will add a `user_id` parameter to all requests sent to n8n webhooks. Each workflow must be updated to:

1. **Extract the `user_id`** from incoming requests
2. **Filter data by user** in database operations
3. **Add user metadata** to Qdrant vectors for user-isolated searches

## Required Changes by Workflow

### 1. Document Upload Workflow (`Document_Upload_Only.json`)

**Current webhook URL:** `/upload-document`

**Changes needed:**

1. **Extract user_id from form data:**
   - The Next.js BFF now sends `user_id` as a form field along with the file
   - Add a node to extract: `{{ $json.user_id }}`

2. **Update PostgreSQL INSERT statement:**
   ```sql
   -- BEFORE:
   INSERT INTO documents (file_id, file_name, file_type, file_size, file_path) 
   VALUES ('{{ $json.file_id }}', '{{ $json.file_name }}', '{{ $json.file_type }}', {{ $json.file_size }}, '{{ $json.file_path }}')
   
   -- AFTER:
   INSERT INTO documents (file_id, file_name, file_type, file_size, file_path, user_id) 
   VALUES ('{{ $json.file_id }}', '{{ $json.file_name }}', '{{ $json.file_type }}', {{ $json.file_size }}, '{{ $json.file_path }}', '{{ $json.user_id }}')
   ```

### 2. Document Status List Workflow (`Document_Status___List.json`)

**Current webhook URL:** `/document-status`

**Changes needed:**

1. **Extract user_id from query parameters:**
   - The Next.js BFF sends `user_id` as a query parameter: `?user_id=<user_id>`
   - Access with: `{{ $node["Webhook"].json["query"]["user_id"] }}`

2. **Update PostgreSQL SELECT statement:**
   ```sql
   -- BEFORE:
   SELECT * FROM documents ORDER BY upload_time DESC
   
   -- AFTER:
   SELECT * FROM documents 
   WHERE user_id = '{{ $node["Webhook"].json["query"]["user_id"] }}'
   ORDER BY upload_time DESC
   ```

### 3. Document Processing Workflow (`Document_Process___Ingest.json`)

**This scheduled workflow needs significant changes:**

**Changes needed:**

1. **Process documents for all users:**
   ```sql
   -- Update the initial query to process documents for all users:
   SELECT * FROM documents 
   WHERE processing_status = 'uploaded' 
   ORDER BY upload_time ASC 
   LIMIT 10
   ```

2. **Add user_id to Qdrant metadata:**
   - When creating Qdrant points, include the user_id in the payload metadata:
   ```json
   {
     "points": [
       {
         "id": "{{ $json.point_id }}",
         "vector": [/* embedding vector */],
         "payload": {
           "file_id": "{{ $json.file_id }}",
           "chunk_text": "{{ $json.chunk_text }}",
           "chunk_index": {{ $json.chunk_index }},
           "user_id": "{{ $json.user_id }}"  // <- ADD THIS
         }
       }
     ]
   }
   ```

3. **Update document status with user_id:**
   ```sql
   -- Update the processing status update query:
   UPDATE documents 
   SET processing_status = '{{ $json.status }}', 
       chunks_created = {{ $json.chunks_created }}, 
       vector_count = {{ $json.vector_count }}
   WHERE file_id = '{{ $json.file_id }}' 
   AND user_id = '{{ $json.user_id }}'  -- <- ADD THIS
   ```

### 4. Document Delete Workflow (`Document_Delete.json`)

**Current webhook URL:** `/delete-document`

**Changes needed:**

1. **Extract user_id from request body:**
   - The Next.js BFF sends both `file_id` and `user_id` in the JSON body
   - Access with: `{{ $json.user_id }}`

2. **Update PostgreSQL operations with user verification:**
   ```sql
   -- BEFORE:
   SELECT * FROM documents WHERE file_id = '{{ $json.file_id }}'
   
   -- AFTER:
   SELECT * FROM documents 
   WHERE file_id = '{{ $json.file_id }}' 
   AND user_id = '{{ $json.user_id }}'
   ```

   ```sql
   -- BEFORE:
   DELETE FROM documents WHERE file_id = '{{ $json.file_id }}'
   
   -- AFTER:
   DELETE FROM documents 
   WHERE file_id = '{{ $json.file_id }}' 
   AND user_id = '{{ $json.user_id }}'
   ```

3. **Update Qdrant deletion to include user filter:**
   ```json
   {
     "filter": {
       "must": [
         {
           "key": "file_id",
           "match": {
             "value": "{{ $json.file_id }}"
           }
         },
         {
           "key": "user_id",
           "match": {
             "value": "{{ $json.user_id }}"
           }
         }
       ]
     }
   }
   ```

### 5. RAG Chat Workflow (`RAG_Chat.json`)

**Current webhook URL:** `/chat`

**Changes needed:**

1. **Extract user_id from request body:**
   - The Next.js BFF sends both `message` and `user_id` in the JSON body
   - Access with: `{{ $json.user_id }}`

2. **Update Qdrant search with user filter:**
   ```json
   {
     "vector": [/* query embedding */],
     "limit": 5,
     "filter": {
       "must": [
         {
           "key": "user_id",
           "match": {
             "value": "{{ $json.user_id }}"
           }
         }
       ]
     }
   }
   ```

3. **Update document context queries:**
   ```sql
   -- When fetching document context, filter by user:
   SELECT file_name, processing_status 
   FROM documents 
   WHERE user_id = '{{ $json.user_id }}'
   AND processing_status = 'completed'
   ```

## Implementation Steps

### Step 1: Update Database Schema
✅ **COMPLETED** - The database has been updated with user tables and user_id foreign key

### Step 1.5: Update Next.js API Routes 
🔄 **PENDING** - The Next.js API routes need to be updated to:
1. **Extract user session** from NextAuth
2. **Add user_id to n8n webhook calls** 
3. **Handle authentication errors**

Current API routes that need updates:
- `/api/documents/upload/route.ts` - Add user_id to form data sent to n8n
- `/api/documents/route.ts` - Add user_id as query parameter to n8n  
- `/api/documents/delete/route.ts` - Add user_id to JSON body sent to n8n
- `/api/chat/route.ts` - Add user_id to JSON body sent to n8n

### Step 2: Update Each Workflow
For each workflow file in `n8n/demo-data/workflows/`:

1. **Open the workflow** in n8n editor
2. **Add user_id extraction** nodes where needed
3. **Update all SQL queries** to include user_id filters
4. **Update Qdrant operations** to include user_id in metadata/filters
5. **Test the workflow** with sample data
6. **Export and save** the updated workflow JSON

### Step 3: Test Multi-Tenancy

1. **Create two test users** in the Next.js app
2. **Upload documents** as each user
3. **Verify isolation**: 
   - User A cannot see User B's documents
   - User A's chat only searches User A's documents
   - User A cannot delete User B's documents

## Security Notes

⚠️ **Critical**: Every database query MUST include the `user_id` filter to prevent data leakage between users.

⚠️ **Important**: The Next.js BFF validates the user's session before sending requests to n8n, so you can trust the `user_id` parameter.

## Qdrant Collection Migration

If you have existing data in Qdrant, you'll need to either:

1. **Clear the collection** and re-process all documents (recommended for demo)
2. **Add default user_id** to existing points via Qdrant API

For option 1 (recommended):
```bash
# Clear existing vectors
curl -X DELETE 'http://localhost:6333/collections/documents/points' \
  -H 'Content-Type: application/json' \
  -d '{"filter": {}}'
```

## Error Handling

Add error handling for missing `user_id`:

```javascript
// In each workflow, add a conditional node:
if (!$json.user_id) {
  return {
    success: false,
    error: "Missing user authentication"
  };
}
```

## Testing Commands

After implementing changes, test with:

```bash
# Test upload (with authentication)
curl -X POST http://localhost/api/documents/upload \
  -H "Cookie: next-auth.session-token=<your-session-token>" \
  -F "data=@test-file.txt"

# Test chat (with authentication)  
curl -X POST http://localhost/api/chat \
  -H "Cookie: next-auth.session-token=<your-session-token>" \
  -H "Content-Type: application/json" \
  -d '{"message": "What is in my documents?"}'
```

## Migration Checklist

### Frontend & API (Next.js)
- [x] ✅ Authentication system working (NextAuth.js v5)
- [x] ✅ Database schema updated with user tables
- [x] ✅ UI restored with components (ChatWindow, DocumentUploader, DocumentList)
- [x] ✅ User profile section added to header
- [ ] 🔄 Update `/api/documents/upload/route.ts` with authentication & n8n integration
- [ ] 🔄 Update `/api/documents/route.ts` with authentication & n8n integration  
- [ ] 🔄 Update `/api/documents/delete/route.ts` with authentication & n8n integration
- [ ] 🔄 Update `/api/chat/route.ts` with authentication & n8n integration

### N8N Workflows
- [ ] Update `Document_Upload_Only.json` with user_id handling
- [ ] Update `Document_Status___List.json` with user filtering  
- [ ] Update `Document_Process___Ingest.json` with user metadata
- [ ] Update `Document_Delete.json` with user verification
- [ ] Update `RAG_Chat.json` with user-filtered search

### Testing & Cleanup
- [ ] Clear existing Qdrant data or migrate with user_id
- [ ] Test multi-user isolation
- [ ] Verify no data leakage between users 