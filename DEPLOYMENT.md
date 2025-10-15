# Deployment Guide

## For Someone Pulling This Project

### Minimum Requirements
- Docker Desktop installed and running
- OpenAI API key
- 5-10 minutes for initial setup

### Step-by-Step Deployment

1. **Get the code**
   ```bash
   git clone <repository-url>
   cd self-hosted-ai-starter-kit
   ```

2. **Configure environment**
   ```bash
   # Copy the example environment file
   cp .env.example .env
   ```

3. **Add your OpenAI API key**
   Open `.env` in any text editor and replace:
   ```
   OPENAI_API_KEY=your-openai-api-key-here
   ```
   with your actual OpenAI API key from https://platform.openai.com/api-keys

4. **Start the application**
   ```bash
   docker-compose up -d
   ```
   
   This command will:
   - Download all required Docker images (~2-3 GB)
   - Create containers for all services
   - Set up databases automatically
   - Import n8n workflows
   - Start all services
   
   **First run takes 5-10 minutes.** Subsequent starts take ~30 seconds.

5. **Verify it's running**
   ```bash
   docker-compose ps
   ```
   
   You should see all containers with status "Up" or "Exited (0)" for n8n-import.

6. **Access the application**
   - Open your browser to http://localhost
   - Create an account
   - Start uploading documents and chatting!

### Default Credentials

The default credentials are set in your `.env` file:

- **n8n Admin**: 
  - URL: http://localhost/n8n/
  - Username: `admin` (from N8N_USER)
  - Password: `Password1` (from N8N_PASS)

- **PGAdmin** (optional):
  - URL: http://localhost:5050
  - Email: `admin@admin.com`
  - Password: `admin`

### Troubleshooting

**Problem**: Containers won't start
```bash
# Check logs
docker-compose logs

# Try stopping and restarting
docker-compose down
docker-compose up -d
```

**Problem**: "Can't connect to OpenAI"
- Verify your `OPENAI_API_KEY` in `.env` is correct
- Restart containers: `docker-compose restart`

**Problem**: Port 80 already in use
- Another service is using port 80
- Option 1: Stop that service
- Option 2: Edit `docker-compose.yml` and change nginx ports from `80:80` to `8080:80`, then access at http://localhost:8080

**Problem**: Need to start fresh
```bash
# This will delete all data and start over
docker-compose down -v
docker-compose up -d
```

### Stopping the Application

```bash
# Stop all containers (data persists)
docker-compose stop

# Stop and remove containers (data persists in volumes)
docker-compose down

# Stop and remove everything including data
docker-compose down -v
```

### Updating the Application

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose down
docker-compose up -d --build
```

## For Production Deployment

### Security Hardening

Before deploying to production, you MUST change these values in `.env`:

1. **Generate secure secrets**:
   ```bash
   # For N8N_ENCRYPTION_KEY
   openssl rand -hex 32
   
   # For AUTH_SECRET and NEXTAUTH_SECRET
   openssl rand -base64 32
   ```

2. **Change default passwords**:
   - `POSTGRES_PASSWORD`: Use a strong database password
   - `N8N_USER` and `N8N_PASS`: Change from defaults
   - `PGADMIN_DEFAULT_PASSWORD`: Change if using PGAdmin

3. **Update URLs** for your domain:
   ```env
   N8N_EDITOR_BASE_URL=https://yourdomain.com/n8n/
   N8N_PUBLIC_URL=https://yourdomain.com/n8n/
   WEBHOOK_URL=https://yourdomain.com/n8n/webhook/
   NEXTAUTH_URL=https://yourdomain.com
   AUTH_URL=https://yourdomain.com
   N8N_CORS_ALLOWED_ORIGINS=https://yourdomain.com
   ```

4. **Set up SSL/HTTPS**:
   - Configure SSL certificates in nginx
   - Or use a reverse proxy like Cloudflare

5. **Configure OAuth** (optional but recommended):
   - Set up Google OAuth for authentication
   - Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
   - See [OAUTH_SETUP_GUIDE.md](OAUTH_SETUP_GUIDE.md) for details

### Resource Requirements

**Minimum**:
- 2 CPU cores
- 4 GB RAM
- 20 GB disk space

**Recommended**:
- 4 CPU cores
- 8 GB RAM
- 50 GB disk space (depends on document uploads)

### Backup

Important data locations (Docker volumes):
- `n8n_storage`: Workflow configurations
- `postgres_storage`: Database (documents, users, metadata)
- `qdrant_storage`: Vector embeddings

Backup command:
```bash
# Backup all volumes
docker run --rm -v n8n_storage:/data -v $(pwd)/backups:/backup alpine tar czf /backup/n8n-backup.tar.gz /data
docker run --rm -v postgres_storage:/data -v $(pwd)/backups:/backup alpine tar czf /backup/postgres-backup.tar.gz /data
docker run --rm -v qdrant_storage:/data -v $(pwd)/backups:/backup alpine tar czf /backup/qdrant-backup.tar.gz /data
```

### Monitoring

Check container health:
```bash
docker-compose ps
docker-compose logs -f
```

Access logs for specific services:
```bash
docker-compose logs frontend
docker-compose logs n8n
docker-compose logs postgres
docker-compose logs qdrant
```

