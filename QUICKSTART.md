# Complete Setup & Quick Start Guide

This guide provides step-by-step instructions to set up and run the E-Commerce application using different deployment methods.

---

## Table of Contents

1. [Prerequisites Installation](#prerequisites-installation)
2. [Option 1: Docker Compose (Easiest)](#option-1-docker-compose-easiest)
3. [Option 2: Kubernetes with Raw Manifests](#option-2-kubernetes-with-raw-manifests)
4. [Option 3: Kubernetes with Helm](#option-3-kubernetes-with-helm)
5. [Setting Up Monitoring](#setting-up-monitoring)
6. [Accessing the Application](#accessing-the-application)
7. [Development Setup](#development-setup)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites Installation

### macOS

```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Docker Desktop
brew install --cask docker

# Install Minikube
brew install minikube

# Install kubectl
brew install kubectl

# Install Helm
brew install helm

# Install Node.js (for local frontend development)
brew install node

# Install Python (for local backend development)
brew install python@3.11

# Verify installations
docker --version
minikube version
kubectl version --client
helm version
node --version
python3 --version
```

### Linux (Ubuntu/Debian)

```bash
# Install Docker
sudo apt-get update
sudo apt-get install -y docker.io docker-compose
sudo usermod -aG docker $USER

# Install Minikube
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Install kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install kubectl /usr/local/bin/kubectl

# Install Helm
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Python
sudo apt-get install -y python3.11 python3.11-venv python3-pip
```

### Windows

```powershell
# Install using Chocolatey
choco install docker-desktop minikube kubernetes-cli kubernetes-helm nodejs python
```

---

## Option 1: Docker Compose (Easiest)

**Best for:** Local development and testing

### Step 1: Clone/Navigate to Project

```bash
cd /path/to/kubernetes_project
```

### Step 2: Start All Services

```bash
# Start services in detached mode
docker-compose up -d

# View logs
docker-compose logs -f
```

### Step 3: Seed the Database

```bash
# Run the seed container to populate demo data
docker-compose run --rm seed
```

### Step 4: Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/api/docs |
| MySQL | localhost:3306 |

### Step 5: Stop Services

```bash
# Stop services
docker-compose down

# Stop and remove volumes (clears database)
docker-compose down -v
```

---

## Option 2: Kubernetes with Raw Manifests

**Best for:** Learning Kubernetes concepts step-by-step

### Step 1: Start Minikube

```bash
# Start Minikube with adequate resources
minikube start --cpus=4 --memory=8192 --driver=docker

# Enable required addons
minikube addons enable ingress
minikube addons enable metrics-server

# Verify cluster is running
kubectl cluster-info
kubectl get nodes
```

### Step 2: Build Docker Images

```bash
# Point Docker to Minikube's Docker daemon
eval $(minikube docker-env)

# Build backend image
docker build -t ecommerce-backend:latest ./backend

# Build frontend image
docker build -t ecommerce-frontend:latest ./frontend

# Verify images are built
docker images | grep ecommerce
```

### Step 3: Deploy MySQL Database

```bash
# Create namespace
kubectl apply -f k8s/namespace.yaml

# Deploy MySQL (secrets, configmap, statefulset, service)
kubectl apply -f k8s/mysql/

# Wait for MySQL to be ready
kubectl wait --for=condition=ready pod -l app=mysql -n ecommerce --timeout=180s

# Verify MySQL is running
kubectl get pods -n ecommerce -l app=mysql
```

### Step 4: Deploy Backend

```bash
# Deploy backend (secrets, configmap, deployment, service)
kubectl apply -f k8s/backend/

# Wait for backend to be ready
kubectl wait --for=condition=ready pod -l app=ecommerce-backend -n ecommerce --timeout=120s

# Verify backend is running
kubectl get pods -n ecommerce -l app=ecommerce-backend
```

### Step 5: Deploy Frontend

```bash
# Deploy frontend (configmap, deployment, service)
kubectl apply -f k8s/frontend/

# Wait for frontend to be ready
kubectl wait --for=condition=ready pod -l app=ecommerce-frontend -n ecommerce --timeout=120s

# Verify frontend is running
kubectl get pods -n ecommerce -l app=ecommerce-frontend
```

### Step 6: Deploy Ingress

```bash
# Deploy ingress
kubectl apply -f k8s/ingress/

# Verify ingress is created
kubectl get ingress -n ecommerce
```

### Step 7: Seed the Database

```bash
# Run the seed job
kubectl apply -f k8s/jobs/seed-job.yaml

# Check job status
kubectl get jobs -n ecommerce

# View seed job logs
kubectl logs job/seed-database -n ecommerce
```

### Step 8: Configure Local DNS

```bash
# Get Minikube IP
MINIKUBE_IP=$(minikube ip)
echo "Minikube IP: $MINIKUBE_IP"

# Add to /etc/hosts
echo "$MINIKUBE_IP ecommerce.local" | sudo tee -a /etc/hosts

# Verify DNS entry
cat /etc/hosts | grep ecommerce
```

### Step 9: Access the Application

```bash
# Open in browser
open http://ecommerce.local

# Or use minikube tunnel (alternative)
minikube tunnel
```

### Verify All Resources

```bash
# View all resources in ecommerce namespace
kubectl get all -n ecommerce

# Expected output:
# NAME                                      READY   STATUS    RESTARTS   AGE
# pod/ecommerce-backend-xxx                 1/1     Running   0          5m
# pod/ecommerce-frontend-xxx                1/1     Running   0          4m
# pod/mysql-0                               1/1     Running   0          6m
#
# NAME                         TYPE        CLUSTER-IP      PORT(S)
# service/ecommerce-backend    ClusterIP   10.x.x.x        8000/TCP
# service/ecommerce-frontend   ClusterIP   10.x.x.x        80/TCP
# service/mysql                ClusterIP   None            3306/TCP
#
# NAME                                 READY   UP-TO-DATE   AVAILABLE
# deployment.apps/ecommerce-backend    2/2     2            2
# deployment.apps/ecommerce-frontend   2/2     2            2
```

---

## Option 3: Kubernetes with Helm

**Best for:** Production-like deployments with parameterized configuration

### Step 1: Start Minikube (if not already running)

```bash
minikube start --cpus=4 --memory=8192 --driver=docker
minikube addons enable ingress
minikube addons enable metrics-server
```

### Step 2: Build Docker Images

```bash
eval $(minikube docker-env)
docker build -t ecommerce-backend:latest ./backend
docker build -t ecommerce-frontend:latest ./frontend
```

### Step 3: Install with Helm

```bash
# Install the chart
helm install ecommerce ./helm/ecommerce \
  -n ecommerce \
  --create-namespace

# Watch deployment progress
kubectl get pods -n ecommerce -w
```

### Step 4: Verify Installation

```bash
# Check Helm release status
helm status ecommerce -n ecommerce

# List all releases
helm list -n ecommerce
```

### Step 5: Configure DNS and Access

```bash
# Add to /etc/hosts
echo "$(minikube ip) ecommerce.local" | sudo tee -a /etc/hosts

# Access application
open http://ecommerce.local
```

### Custom Values Deployment

Create a custom values file for different environments:

```bash
# Create production values file
cat > values-production.yaml << EOF
backend:
  replicaCount: 5
  resources:
    requests:
      cpu: 500m
      memory: 512Mi
    limits:
      cpu: 1000m
      memory: 1Gi

frontend:
  replicaCount: 3

mysql:
  primary:
    persistence:
      size: 10Gi

ingress:
  host: ecommerce.production.com
EOF

# Install with custom values
helm install ecommerce ./helm/ecommerce \
  -n ecommerce \
  --create-namespace \
  -f values-production.yaml
```

### Helm Upgrade and Rollback

```bash
# Upgrade release
helm upgrade ecommerce ./helm/ecommerce -n ecommerce

# View release history
helm history ecommerce -n ecommerce

# Rollback to previous version
helm rollback ecommerce 1 -n ecommerce
```

---

## Setting Up Monitoring

### Step 1: Add Prometheus Helm Repository

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

### Step 2: Install Prometheus Stack

```bash
# Create monitoring namespace and install
helm install prometheus prometheus-community/kube-prometheus-stack \
  -n monitoring \
  --create-namespace \
  -f monitoring/prometheus/values.yaml

# Wait for pods to be ready
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=prometheus -n monitoring --timeout=300s
```

### Step 3: Apply Custom Monitoring Configurations

```bash
# Apply ServiceMonitor for backend metrics
kubectl apply -f monitoring/prometheus/servicemonitor.yaml

# Apply alert rules
kubectl apply -f monitoring/prometheus/rules.yaml
```

### Step 4: Access Monitoring Dashboards

```bash
# Access Grafana (in a new terminal)
kubectl port-forward svc/prometheus-grafana 3000:80 -n monitoring

# Access Prometheus (in another terminal)
kubectl port-forward svc/prometheus-kube-prometheus-prometheus 9090:9090 -n monitoring
```

| Service | URL | Credentials |
|---------|-----|-------------|
| Grafana | http://localhost:3000 | admin / admin |
| Prometheus | http://localhost:9090 | - |
| AlertManager | http://localhost:9093 | - |

### Step 5: Import Custom Dashboard

1. Open Grafana at http://localhost:3000
2. Login with admin/admin
3. Go to Dashboards → Import
4. Upload `monitoring/grafana/dashboard-ecommerce.json`
5. Select Prometheus data source
6. Click Import

---

## Accessing the Application

### URLs

| Deployment Method | Frontend | Backend API | API Docs |
|-------------------|----------|-------------|----------|
| Docker Compose | http://localhost | http://localhost:8000 | http://localhost:8000/api/docs |
| Kubernetes | http://ecommerce.local | http://ecommerce.local/api | http://ecommerce.local/api/docs |

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ecommerce.com | admin123 |
| User | user@example.com | user123 |

### Port Forwarding (Alternative Access)

If ingress is not working, use port forwarding:

```bash
# Frontend
kubectl port-forward svc/ecommerce-frontend 8080:80 -n ecommerce
# Access at http://localhost:8080

# Backend
kubectl port-forward svc/ecommerce-backend 8000:8000 -n ecommerce
# Access at http://localhost:8000/api/docs
```

---

## Development Setup

### Backend Local Development

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_HOST=localhost
export DATABASE_PORT=3306
export DATABASE_NAME=ecommerce
export DATABASE_USER=ecommerce
export DATABASE_PASSWORD=ecommerce123
export JWT_SECRET_KEY=dev-secret-key

# Start MySQL (if not using Docker)
# Or use: docker run -d -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=ecommerce mysql:8.0

# Run the application
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Seed database
python -m app.seed_data
```

### Frontend Local Development

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

---

## Troubleshooting

### Common Issues

#### 1. Pods Not Starting

```bash
# Check pod status
kubectl get pods -n ecommerce

# Describe pod for details
kubectl describe pod <pod-name> -n ecommerce

# Check pod logs
kubectl logs <pod-name> -n ecommerce

# Check events
kubectl get events -n ecommerce --sort-by='.lastTimestamp'
```

#### 2. Database Connection Failed

```bash
# Verify MySQL is running
kubectl get pods -n ecommerce -l app=mysql

# Check MySQL logs
kubectl logs mysql-0 -n ecommerce

# Test MySQL connection from backend pod
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- \
  python -c "from app.database import engine; print('Connection OK')"
```

#### 3. Ingress Not Working

```bash
# Verify ingress controller is running
kubectl get pods -n ingress-nginx

# Check ingress status
kubectl describe ingress ecommerce-ingress -n ecommerce

# Restart ingress controller
minikube addons disable ingress
minikube addons enable ingress

# Use tunnel as alternative
minikube tunnel
```

#### 4. Images Not Found

```bash
# Make sure you're using Minikube's Docker
eval $(minikube docker-env)

# Rebuild images
docker build -t ecommerce-backend:latest ./backend
docker build -t ecommerce-frontend:latest ./frontend

# Verify images exist
docker images | grep ecommerce

# Restart deployments
kubectl rollout restart deployment/ecommerce-backend -n ecommerce
kubectl rollout restart deployment/ecommerce-frontend -n ecommerce
```

#### 5. Helm Installation Failed

```bash
# Check release status
helm status ecommerce -n ecommerce

# View Helm history
helm history ecommerce -n ecommerce

# Uninstall and reinstall
helm uninstall ecommerce -n ecommerce
helm install ecommerce ./helm/ecommerce -n ecommerce --create-namespace
```

### Useful Debug Commands

```bash
# View all resources
kubectl get all -n ecommerce

# View pod logs
kubectl logs -f deployment/ecommerce-backend -n ecommerce

# Execute shell in pod
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- /bin/bash

# Port forward for debugging
kubectl port-forward svc/ecommerce-backend 8000:8000 -n ecommerce

# View resource usage
kubectl top pods -n ecommerce
kubectl top nodes

# View events
kubectl get events -n ecommerce --sort-by='.lastTimestamp' | tail -20
```

---

## Cleanup

### Docker Compose

```bash
docker-compose down -v
```

### Kubernetes

```bash
# Delete application
kubectl delete namespace ecommerce

# Delete monitoring
kubectl delete namespace monitoring

# Or with Helm
helm uninstall ecommerce -n ecommerce
helm uninstall prometheus -n monitoring
```

### Minikube

```bash
# Stop Minikube
minikube stop

# Delete cluster
minikube delete

# Remove /etc/hosts entry
sudo sed -i '' '/ecommerce.local/d' /etc/hosts
```

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────────────┐
│                  QUICK REFERENCE                            │
├─────────────────────────────────────────────────────────────┤
│ START MINIKUBE                                              │
│   minikube start --cpus=4 --memory=8192                     │
│   minikube addons enable ingress                            │
├─────────────────────────────────────────────────────────────┤
│ BUILD IMAGES                                                │
│   eval $(minikube docker-env)                               │
│   docker build -t ecommerce-backend:latest ./backend        │
│   docker build -t ecommerce-frontend:latest ./frontend      │
├─────────────────────────────────────────────────────────────┤
│ DEPLOY WITH HELM                                            │
│   helm install ecommerce ./helm/ecommerce -n ecommerce      │
│        --create-namespace                                   │
├─────────────────────────────────────────────────────────────┤
│ CONFIGURE DNS                                               │
│   echo "$(minikube ip) ecommerce.local" | sudo tee -a       │
│        /etc/hosts                                           │
├─────────────────────────────────────────────────────────────┤
│ ACCESS APPLICATION                                          │
│   http://ecommerce.local                                    │
├─────────────────────────────────────────────────────────────┤
│ VIEW PODS                                                   │
│   kubectl get pods -n ecommerce                             │
├─────────────────────────────────────────────────────────────┤
│ VIEW LOGS                                                   │
│   kubectl logs -f deployment/ecommerce-backend -n ecommerce │
├─────────────────────────────────────────────────────────────┤
│ CLEANUP                                                     │
│   helm uninstall ecommerce -n ecommerce                     │
│   minikube delete                                           │
└─────────────────────────────────────────────────────────────┘
```

Happy Learning! 🚀

