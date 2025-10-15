# RAG Document Assistant

A complete self-hosted RAG (Retrieval-Augmented Generation) application that allows you to upload documents and ask intelligent questions about their content. Built with n8n for backend workflows, React for the frontend, and powered by OpenAI and Qdrant.

## Features

- **📄 Smart Document Upload**: Supports PDF, DOCX, and TXT files with automatic content extraction
- **🧠 Intelligent Chat**: Ask questions in natural language and get context-aware responses
- **🗂️ Document Management**: View, manage, and delete uploaded documents
- **🔍 Advanced RAG**: Powered by OpenAI embeddings and Qdrant vector database
- **🚀 Modern UI**: Clean, responsive interface built with React and Tailwind CSS
- **🐳 Docker Ready**: Complete containerized setup with docker-compose

## Architecture

The application consists of several components:

### Backend (n8n Workflows)
- **Document Upload & Ingestion**: Processes uploaded files, creates embeddings, and stores in vector database
- **List Documents**: Retrieves all uploaded documents with metadata
- **Delete Document**: Removes documents and all associated vector data
- **RAG Chat**: Handles chat queries with intelligent document retrieval

### Frontend (React + TypeScript)
- **Document Uploader**: Drag-and-drop interface for file uploads
- **Document List**: Displays uploaded documents with management options
- **Chat Window**: Real-time chat interface for querying documents
- **API Service**: Centralized API communication layer

### Infrastructure
- **n8n**: Workflow automation and API endpoints
- **Qdrant**: Vector database for document embeddings
- **PostgreSQL**: Metadata and workflow storage
- **OpenAI**: Text embeddings and chat completion

## Quick Start

### TL;DR - Get Running in 3 Steps

If you have Docker installed and an OpenAI API key:

```bash
# 1. Clone and navigate to the project
git clone <repository-url>
cd self-hosted-ai-starter-kit

# 2. Set up environment
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 3. Start everything
docker-compose up -d
```

Wait 5-10 minutes for first-time setup, then visit http://localhost

For more detailed deployment instructions, troubleshooting, and production deployment, see [DEPLOYMENT.md](DEPLOYMENT.md)

### Prerequisites

- Docker and Docker Compose
- OpenAI API key ([get one here](https://platform.openai.com/api-keys))

### Detailed Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd self-hosted-ai-starter-kit
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   **REQUIRED:** Edit `.env` and add your OpenAI API key:
   ```env
   OPENAI_API_KEY=your-actual-openai-api-key-here
   ```
   
   The other variables have sensible defaults for local development, but you should change them for production:
   - Database passwords (`POSTGRES_PASSWORD`)
   - Security secrets (`N8N_ENCRYPTION_KEY`, `AUTH_SECRET`, `NEXTAUTH_SECRET`)
   - n8n admin credentials (`N8N_USER`, `N8N_PASS`)

3. **Start the application**
   ```bash
   docker-compose up -d
   ```
   
   This will:
   - Pull all necessary Docker images
   - Create and start all containers
   - Initialize databases
   - Import n8n workflows automatically
   
   First-time setup may take 5-10 minutes depending on your internet connection.

4. **Access the applications**
   - **Frontend**: http://localhost - Main RAG application
   - **n8n**: http://localhost/n8n/ - Workflow management (login with credentials from `.env`)
   - **Qdrant**: http://localhost:6333/dashboard - Vector database dashboard
   - **PGAdmin**: http://localhost:5050 - Database management (optional)

### Initial Setup

1. **Verify n8n workflows are active**
   - The workflows are automatically imported on first run
   - Access n8n at http://localhost/n8n/ (use credentials from your `.env` file)
   - Check that these workflows are activated:
     - Document Upload & Ingestion
     - Document Process & Ingest
     - Document Status & List  
     - Delete Document
     - RAG Chat
   - If any workflow shows as inactive, click to activate it

2. **Start using the application**
   - Go to http://localhost
   - Create an account or sign in
   - Upload your first document
   - Start asking questions!

**Note:** The OpenAI credentials are automatically configured from your `.env` file. If you need to update them, change the `OPENAI_API_KEY` in `.env` and restart the containers with `docker-compose restart`.

## Usage

### Uploading Documents

1. Navigate to the main application at http://localhost:3000
2. Drag and drop files into the upload area or click to browse
3. Supported formats: PDF, DOCX, TXT (max 50MB)
4. Files are automatically processed and chunked for optimal RAG performance

### Asking Questions

1. Use the chat interface on the right side of the application
2. Ask specific questions about your uploaded documents
3. The AI will search through your documents and provide contextual answers
4. Each response shows how many documents were used for the answer

### Managing Documents

1. View all uploaded documents in the document list
2. See metadata including upload time, file type, and chunk count
3. Delete documents when no longer needed (removes all associated data)

## Development

### Frontend Development

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:3000 with hot reloading.

### Backend Development

The backend is managed through n8n workflows. To modify:

1. Access n8n at http://localhost:5678
2. Edit the existing workflows or create new ones
3. Test using the built-in n8n interface
4. Export updated workflows to `n8n/demo-data/workflows/`

### API Endpoints

The n8n workflows expose these webhook endpoints:

- `POST /webhook/upload-document` - Upload and process documents
- `GET /webhook/list-documents` - Get list of uploaded documents  
- `POST /webhook/delete-document` - Delete a document by file_id
- `POST /webhook/chat` - Send chat messages for RAG responses

## Troubleshooting

### Common Issues

1. **OpenAI API errors**: Verify your API key is correct and has sufficient credits
2. **Vector search not working**: Ensure Qdrant is running and collections are created
3. **File upload fails**: Check file size (max 50MB) and format (PDF/DOCX/TXT)
4. **n8n workflows not active**: Manually activate workflows in the n8n interface

### Logs

View logs for debugging:
```bash
# All services
docker-compose logs

# Specific service
docker-compose logs n8n
docker-compose logs frontend
docker-compose logs qdrant
```

### Reset Data

To completely reset the application:
```bash
docker-compose down -v
docker-compose up -d
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key for embeddings and chat | Required |
| `POSTGRES_USER` | PostgreSQL username | postgres |
| `POSTGRES_PASSWORD` | PostgreSQL password | Required |
| `POSTGRES_DB` | PostgreSQL database name | n8n |
| `N8N_ENCRYPTION_KEY` | n8n encryption key | Required |
| `N8N_USER_MANAGEMENT_JWT_SECRET` | n8n JWT secret | Required |

### Customization

- **Frontend styling**: Edit Tailwind classes in React components
- **Workflow logic**: Modify n8n workflows through the web interface
- **Vector settings**: Adjust chunk size, overlap, and search parameters in workflows
- **UI behavior**: Customize React components in `frontend/src/components/`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Review n8n workflow configurations
3. Check Docker container logs
4. Open an issue with detailed information

## Acknowledgments

- Built with [n8n](https://n8n.io/) for workflow automation
- Powered by [OpenAI](https://openai.com/) for embeddings and chat
- Vector storage by [Qdrant](https://qdrant.tech/)
- Frontend built with [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/)
- Developed with [Vite](https://vitejs.dev/) for fast development
