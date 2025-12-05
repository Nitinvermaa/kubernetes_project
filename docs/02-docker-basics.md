# Docker Basics

This guide covers Docker fundamentals, Dockerfile best practices, and container optimization techniques essential for Kubernetes deployments.

## Table of Contents

1. [What is Docker?](#what-is-docker)
2. [Docker Architecture](#docker-architecture)
3. [Dockerfile Deep Dive](#dockerfile-deep-dive)
4. [Multi-Stage Builds](#multi-stage-builds)
5. [Image Optimization](#image-optimization)
6. [Docker Compose](#docker-compose)
7. [Docker Commands Reference](#docker-commands-reference)

---

## What is Docker?

Docker is a platform for developing, shipping, and running applications in containers. Containers package an application with all its dependencies, ensuring consistency across different environments.

### Containers vs Virtual Machines

```
┌─────────────────────────────────────────────────────────────┐
│           VIRTUAL MACHINES              CONTAINERS          │
├─────────────────────────────┬───────────────────────────────┤
│  ┌─────┐ ┌─────┐ ┌─────┐   │   ┌─────┐ ┌─────┐ ┌─────┐    │
│  │App A│ │App B│ │App C│   │   │App A│ │App B│ │App C│    │
│  ├─────┤ ├─────┤ ├─────┤   │   ├─────┤ ├─────┤ ├─────┤    │
│  │Bins │ │Bins │ │Bins │   │   │Bins │ │Bins │ │Bins │    │
│  ├─────┤ ├─────┤ ├─────┤   │   └──┬──┘ └──┬──┘ └──┬──┘    │
│  │Guest│ │Guest│ │Guest│   │      └───────┼───────┘        │
│  │ OS  │ │ OS  │ │ OS  │   │      ┌───────▼───────┐        │
│  └──┬──┘ └──┬──┘ └──┬──┘   │      │ Container     │        │
│     └───────┼───────┘      │      │   Runtime     │        │
│      ┌──────▼──────┐       │      └───────┬───────┘        │
│      │ Hypervisor  │       │              │                │
│      └──────┬──────┘       │      ┌───────▼───────┐        │
│      ┌──────▼──────┐       │      │   Host OS     │        │
│      │   Host OS   │       │      └───────────────┘        │
│      └─────────────┘       │                               │
└─────────────────────────────┴───────────────────────────────┘
```

| Aspect | Virtual Machines | Containers |
|--------|-----------------|------------|
| Startup Time | Minutes | Seconds |
| Size | Gigabytes | Megabytes |
| Performance | Near-native with overhead | Near-native |
| Isolation | Complete OS isolation | Process-level isolation |
| Resource Usage | High | Low |

---

## Docker Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       DOCKER CLIENT                         │
│                     (docker commands)                        │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST API
┌─────────────────────────▼───────────────────────────────────┐
│                      DOCKER DAEMON                          │
│                       (dockerd)                              │
├─────────────────┬─────────────────┬─────────────────────────┤
│    Images       │   Containers    │      Networks           │
├─────────────────┼─────────────────┼─────────────────────────┤
│    Volumes      │   Plugins       │      ...                │
└─────────────────┴─────────────────┴─────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    DOCKER REGISTRY                          │
│              (Docker Hub, ECR, GCR, etc.)                   │
└─────────────────────────────────────────────────────────────┘
```

### Key Components

1. **Docker Client**: CLI tool to interact with Docker
2. **Docker Daemon**: Background service managing containers
3. **Docker Registry**: Storage for Docker images
4. **Docker Objects**: Images, containers, networks, volumes

---

## Dockerfile Deep Dive

A Dockerfile is a text file containing instructions to build a Docker image.

### Basic Dockerfile Structure

```dockerfile
# Base image
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Copy dependency files
COPY requirements.txt .

# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 8000

# Define environment variable
ENV APP_ENV=production

# Health check
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:8000/health || exit 1

# Run as non-root user
RUN adduser --disabled-password --gecos '' appuser
USER appuser

# Command to run
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Dockerfile Instructions

| Instruction | Purpose | Example |
|-------------|---------|---------|
| `FROM` | Base image | `FROM python:3.11-slim` |
| `WORKDIR` | Set working directory | `WORKDIR /app` |
| `COPY` | Copy files from host | `COPY . .` |
| `ADD` | Copy files (supports URLs, tar extraction) | `ADD app.tar.gz /app` |
| `RUN` | Execute commands during build | `RUN pip install -r requirements.txt` |
| `CMD` | Default command when container starts | `CMD ["python", "app.py"]` |
| `ENTRYPOINT` | Configure container as executable | `ENTRYPOINT ["python"]` |
| `ENV` | Set environment variable | `ENV DEBUG=false` |
| `ARG` | Build-time variable | `ARG VERSION=1.0` |
| `EXPOSE` | Document which ports to publish | `EXPOSE 8080` |
| `VOLUME` | Create mount point | `VOLUME /data` |
| `USER` | Set user for subsequent instructions | `USER appuser` |
| `HEALTHCHECK` | Define health check | `HEALTHCHECK CMD curl localhost` |
| `LABEL` | Add metadata | `LABEL version="1.0"` |

### CMD vs ENTRYPOINT

```dockerfile
# CMD - can be overridden at runtime
CMD ["python", "app.py"]
# docker run myimage python other.py  <- overrides CMD

# ENTRYPOINT - always runs, CMD provides default arguments
ENTRYPOINT ["python"]
CMD ["app.py"]
# docker run myimage other.py  <- runs "python other.py"
```

---

## Multi-Stage Builds

Multi-stage builds reduce image size by separating build and runtime environments.

### Python FastAPI Example

```dockerfile
# ============== BUILD STAGE ==============
FROM python:3.11-slim AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Create virtual environment
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ============== PRODUCTION STAGE ==============
FROM python:3.11-slim AS production

WORKDIR /app

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Create non-root user
RUN addgroup --system --gid 1001 appgroup && \
    adduser --system --uid 1001 --gid 1001 appuser

# Copy application code
COPY --chown=appuser:appgroup . .

# Switch to non-root user
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### React Frontend Example

```dockerfile
# ============== BUILD STAGE ==============
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production=false

# Copy source code
COPY . .

# Build application
RUN npm run build

# ============== PRODUCTION STAGE ==============
FROM nginx:alpine AS production

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Add non-root user
RUN addgroup -S nginx-group && adduser -S nginx-user -G nginx-group

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
```

### Benefits of Multi-Stage Builds

| Aspect | Single Stage | Multi-Stage |
|--------|--------------|-------------|
| Image Size | Large (includes build tools) | Small (only runtime) |
| Security | More attack surface | Minimal attack surface |
| Build Cache | Less efficient | Better layer caching |
| Maintainability | Single complex Dockerfile | Clear separation |

---

## Image Optimization

### 1. Choose Minimal Base Images

```dockerfile
# Avoid - Full image (900MB+)
FROM python:3.11

# Better - Slim image (~150MB)
FROM python:3.11-slim

# Best for static binaries - Alpine (~5MB)
FROM python:3.11-alpine
```

### 2. Optimize Layer Caching

```dockerfile
# BAD - Copying all files invalidates cache when any file changes
COPY . .
RUN pip install -r requirements.txt

# GOOD - Dependencies cached unless requirements.txt changes
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
```

### 3. Minimize Layers

```dockerfile
# BAD - Multiple RUN commands create multiple layers
RUN apt-get update
RUN apt-get install -y curl
RUN apt-get install -y git
RUN rm -rf /var/lib/apt/lists/*

# GOOD - Single RUN command
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        curl \
        git \
    && rm -rf /var/lib/apt/lists/*
```

### 4. Use .dockerignore

Create a `.dockerignore` file to exclude unnecessary files:

```
# .dockerignore
.git
.gitignore
README.md
Dockerfile
docker-compose*.yml
.env
.env.*
__pycache__
*.pyc
*.pyo
.pytest_cache
.coverage
htmlcov
node_modules
npm-debug.log
.DS_Store
*.md
docs/
tests/
```

### 5. Security Best Practices

```dockerfile
# 1. Run as non-root user
RUN adduser --disabled-password --gecos '' appuser
USER appuser

# 2. Don't store secrets in images
# BAD
ENV API_KEY=secret123

# GOOD - Pass at runtime
# docker run -e API_KEY=secret123 myimage

# 3. Use specific image tags
# BAD
FROM python:latest

# GOOD
FROM python:3.11.6-slim-bookworm

# 4. Scan for vulnerabilities
# docker scan myimage
```

---

## Docker Compose

Docker Compose defines and runs multi-container applications.

### docker-compose.yml Structure

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=mysql://user:password@db:3306/ecommerce
      - JWT_SECRET=your-secret-key
    depends_on:
      db:
        condition: service_healthy
    volumes:
      - ./backend:/app
    networks:
      - app-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:80"
    depends_on:
      - backend
    networks:
      - app-network
    restart: unless-stopped

  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: ecommerce
      MYSQL_USER: user
      MYSQL_PASSWORD: password
    volumes:
      - mysql-data:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "3306:3306"
    networks:
      - app-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5

networks:
  app-network:
    driver: bridge

volumes:
  mysql-data:
```

### Docker Compose Commands

```bash
# Start services
docker-compose up

# Start in detached mode
docker-compose up -d

# Build and start
docker-compose up --build

# Stop services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# View logs
docker-compose logs
docker-compose logs -f backend

# Scale services
docker-compose up -d --scale backend=3

# Execute command in service
docker-compose exec backend bash

# View running services
docker-compose ps
```

---

## Docker Commands Reference

### Image Management

```bash
# Build image
docker build -t myimage:tag .
docker build -t myimage:tag -f Dockerfile.prod .

# List images
docker images
docker image ls

# Remove image
docker rmi myimage:tag
docker image rm myimage:tag

# Remove unused images
docker image prune
docker image prune -a  # Remove all unused

# Tag image
docker tag myimage:tag registry/myimage:tag

# Push image
docker push registry/myimage:tag

# Pull image
docker pull nginx:latest

# Inspect image
docker image inspect myimage:tag

# View image history
docker history myimage:tag
```

### Container Management

```bash
# Run container
docker run myimage
docker run -d myimage                    # Detached mode
docker run -p 8080:80 myimage           # Port mapping
docker run -e VAR=value myimage         # Environment variable
docker run -v /host:/container myimage  # Volume mount
docker run --name mycontainer myimage   # Named container
docker run --rm myimage                 # Remove after exit
docker run -it myimage bash             # Interactive terminal

# List containers
docker ps                # Running only
docker ps -a            # All containers

# Stop container
docker stop container_id

# Start stopped container
docker start container_id

# Restart container
docker restart container_id

# Remove container
docker rm container_id
docker rm -f container_id  # Force remove running

# Remove all stopped containers
docker container prune

# View logs
docker logs container_id
docker logs -f container_id  # Follow
docker logs --tail 100 container_id

# Execute command in container
docker exec -it container_id bash
docker exec container_id ls /app

# Copy files
docker cp container_id:/path/file ./local
docker cp ./local container_id:/path/file

# Inspect container
docker inspect container_id

# View resource usage
docker stats
docker stats container_id
```

### Network Management

```bash
# List networks
docker network ls

# Create network
docker network create mynetwork
docker network create --driver bridge mynetwork

# Connect container to network
docker network connect mynetwork container_id

# Disconnect from network
docker network disconnect mynetwork container_id

# Inspect network
docker network inspect mynetwork

# Remove network
docker network rm mynetwork
```

### Volume Management

```bash
# List volumes
docker volume ls

# Create volume
docker volume create myvolume

# Inspect volume
docker volume inspect myvolume

# Remove volume
docker volume rm myvolume

# Remove unused volumes
docker volume prune
```

### System Commands

```bash
# View Docker info
docker info

# View disk usage
docker system df

# Clean up everything
docker system prune
docker system prune -a --volumes  # Remove all unused data
```

---

## Next Steps

Now that you understand Docker basics, proceed to:
1. [Helm Guide](03-helm-guide.md) - Package management for Kubernetes
2. [Monitoring Guide](04-monitoring-guide.md) - Observability with Prometheus & Grafana
3. [Deployment Walkthrough](05-deployment-walkthrough.md) - Step-by-step deployment

