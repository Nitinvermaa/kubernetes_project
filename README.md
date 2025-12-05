# Kubernetes E-Commerce Learning Project

A complete e-commerce application built for learning Kubernetes, Helm, and Docker deployment concepts. This project includes a FastAPI backend, React frontend, MySQL database, and comprehensive monitoring with Prometheus and Grafana.

## Project Overview

```
kubernetes_project/
├── docs/                    # Learning documentation
├── backend/                 # FastAPI Python backend
├── frontend/                # React UI
├── k8s/                     # Raw Kubernetes manifests
├── helm/                    # Helm charts
├── monitoring/              # Prometheus & Grafana configs
└── docker-compose.yml       # Local development
```

## Features

### E-Commerce Application
- User authentication (JWT-based)
- Product catalog with categories
- Shopping cart functionality
- Order processing and history
- RESTful API with OpenAPI documentation

### Kubernetes Deployment
- Deployments with rolling updates
- StatefulSet for MySQL
- ConfigMaps and Secrets
- Liveness and Readiness probes
- NGINX Ingress routing
- Helm charts for templated deployment

### Monitoring
- Prometheus metrics collection
- Grafana dashboards
- Custom application metrics
- Alerting rules

## Prerequisites

- Docker 20.x+
- Minikube 1.30+
- kubectl 1.27+
- Helm 3.12+
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local backend development)

## Quick Start

### Option 1: Docker Compose (Local Development)

```bash
# Start all services
docker-compose up -d

# Seed the database
docker-compose run --rm seed

# Access the application
# Frontend: http://localhost
# Backend API: http://localhost:8000/api/docs
```

### Option 2: Kubernetes with Minikube

```bash
# Start Minikube
minikube start --cpus=4 --memory=8192
minikube addons enable ingress
minikube addons enable metrics-server

# Build Docker images in Minikube
eval $(minikube docker-env)
docker build -t ecommerce-backend:latest ./backend
docker build -t ecommerce-frontend:latest ./frontend

# Deploy with raw Kubernetes manifests
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/mysql/
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress/

# Wait for pods to be ready
kubectl wait --for=condition=ready pod -l app=mysql -n ecommerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=ecommerce-backend -n ecommerce --timeout=120s

# Seed the database
kubectl apply -f k8s/jobs/seed-job.yaml

# Configure local DNS
echo "$(minikube ip) ecommerce.local" | sudo tee -a /etc/hosts

# Access the application
open http://ecommerce.local
```

### Option 3: Helm Deployment

```bash
# Deploy with Helm
helm install ecommerce ./helm/ecommerce -n ecommerce --create-namespace

# Check status
helm status ecommerce -n ecommerce

# Upgrade with custom values
helm upgrade ecommerce ./helm/ecommerce -n ecommerce -f custom-values.yaml

# Uninstall
helm uninstall ecommerce -n ecommerce
```

## Monitoring Setup

```bash
# Add Prometheus Helm repository
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install Prometheus stack with custom values
helm install prometheus prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace \
  -f monitoring/prometheus/values.yaml

# Apply custom ServiceMonitor and alerts
kubectl apply -f monitoring/prometheus/servicemonitor.yaml
kubectl apply -f monitoring/prometheus/rules.yaml

# Access Grafana
kubectl port-forward svc/prometheus-grafana 3000:80 -n monitoring
# Open http://localhost:3000 (admin/admin)

# Access Prometheus
kubectl port-forward svc/prometheus-kube-prometheus-prometheus 9090:9090 -n monitoring
# Open http://localhost:9090
```

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ecommerce.com | admin123 |
| User | user@example.com | user123 |

## API Documentation

When the backend is running, access the interactive API documentation:
- Swagger UI: http://localhost:8000/api/docs
- ReDoc: http://localhost:8000/api/redoc

### Key Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | User registration |
| `/api/auth/login` | POST | User login |
| `/api/products` | GET | List products |
| `/api/products/{id}` | GET | Product details |
| `/api/categories` | GET | List categories |
| `/api/cart` | GET | Get cart |
| `/api/cart/items` | POST | Add to cart |
| `/api/orders` | GET/POST | Orders |
| `/health` | GET | Health check |
| `/metrics` | GET | Prometheus metrics |

## Learning Resources

The `docs/` directory contains comprehensive learning guides:

1. **[Kubernetes Fundamentals](docs/01-kubernetes-fundamentals.md)** - Core K8s concepts
2. **[Docker Basics](docs/02-docker-basics.md)** - Containerization guide
3. **[Helm Guide](docs/03-helm-guide.md)** - Package management
4. **[Monitoring Guide](docs/04-monitoring-guide.md)** - Observability
5. **[Deployment Walkthrough](docs/05-deployment-walkthrough.md)** - Step-by-step guide

## Project Structure Details

### Backend (`/backend`)
- FastAPI framework
- SQLAlchemy ORM with MySQL
- JWT authentication
- Prometheus metrics instrumentation
- Health check endpoints

### Frontend (`/frontend`)
- React 18 with Vite
- Tailwind CSS styling
- React Router for navigation
- Context API for state management
- Responsive design

### Kubernetes (`/k8s`)
- Namespace configuration
- MySQL StatefulSet with PVC
- Backend Deployment with probes
- Frontend Deployment
- NGINX Ingress routing
- ConfigMaps and Secrets

### Helm (`/helm/ecommerce`)
- Parameterized templates
- Configurable values
- Post-install seed job
- Ingress configuration

### Monitoring (`/monitoring`)
- Prometheus values
- ServiceMonitor
- AlertManager rules
- Grafana dashboard JSON

## Useful Commands

```bash
# View pods
kubectl get pods -n ecommerce

# View logs
kubectl logs -f deployment/ecommerce-backend -n ecommerce

# Scale deployment
kubectl scale deployment ecommerce-backend --replicas=5 -n ecommerce

# Port forward
kubectl port-forward svc/ecommerce-backend 8000:8000 -n ecommerce

# Execute shell in pod
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- /bin/bash

# View Helm releases
helm list -n ecommerce

# Rollback Helm release
helm rollback ecommerce 1 -n ecommerce
```

## Troubleshooting

### Pod not starting
```bash
kubectl describe pod <pod-name> -n ecommerce
kubectl logs <pod-name> -n ecommerce
```

### Database connection issues
```bash
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- \
  python -c "from app.database import engine; print('OK')"
```

### Ingress not working
```bash
minikube addons enable ingress
kubectl get ingress -n ecommerce
```

## Cleanup

```bash
# Delete Kubernetes resources
kubectl delete namespace ecommerce
kubectl delete namespace monitoring

# Stop Minikube
minikube stop

# Delete Minikube cluster
minikube delete

# Remove Docker Compose resources
docker-compose down -v
```

## Contributing

This is an educational project. Feel free to fork and modify for your own learning purposes.

## License

MIT License - See LICENSE file for details.

