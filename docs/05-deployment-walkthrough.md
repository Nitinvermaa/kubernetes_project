# Deployment Walkthrough

Step-by-step guide to deploy the E-Commerce application on Minikube with monitoring.

## Prerequisites

### Required Tools

```bash
# Check installed versions
docker --version          # Docker 20.x+
minikube version         # Minikube 1.30+
kubectl version --client # kubectl 1.27+
helm version             # Helm 3.12+
```

### Install Minikube (macOS)

```bash
# Using Homebrew
brew install minikube

# Start Minikube
minikube start --cpus=4 --memory=8192 --driver=docker

# Enable required addons
minikube addons enable ingress
minikube addons enable metrics-server
```

---

## Step 1: Clone and Navigate to Project

```bash
cd /path/to/kubernetes_project
```

## Step 2: Build Docker Images

```bash
# Point Docker to Minikube's Docker daemon
eval $(minikube docker-env)

# Build backend image
docker build -t ecommerce-backend:latest ./backend

# Build frontend image
docker build -t ecommerce-frontend:latest ./frontend

# Verify images
docker images | grep ecommerce
```

## Step 3: Deploy with Raw Kubernetes Manifests

### 3.1 Create Namespace

```bash
kubectl apply -f k8s/namespace.yaml
```

### 3.2 Deploy MySQL

```bash
kubectl apply -f k8s/mysql/
```

Wait for MySQL to be ready:

```bash
kubectl wait --for=condition=ready pod -l app=mysql -n ecommerce --timeout=120s
```

### 3.3 Deploy Backend

```bash
kubectl apply -f k8s/backend/
```

### 3.4 Deploy Frontend

```bash
kubectl apply -f k8s/frontend/
```

### 3.5 Deploy Ingress

```bash
kubectl apply -f k8s/ingress/
```

### 3.6 Verify Deployment

```bash
# Check all resources
kubectl get all -n ecommerce

# Check pods are running
kubectl get pods -n ecommerce -w

# Check services
kubectl get svc -n ecommerce

# Check ingress
kubectl get ingress -n ecommerce
```

## Step 4: Deploy with Helm (Alternative)

```bash
# Install the chart
helm install ecommerce ./helm/ecommerce -n ecommerce --create-namespace

# Or with custom values
helm install ecommerce ./helm/ecommerce -n ecommerce --create-namespace \
  -f ./helm/ecommerce/values-production.yaml

# Check release status
helm status ecommerce -n ecommerce

# List releases
helm list -n ecommerce
```

## Step 5: Setup Monitoring

### 5.1 Add Helm Repositories

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

### 5.2 Install Prometheus Stack

```bash
helm install prometheus prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace \
  -f monitoring/prometheus/values.yaml
```

### 5.3 Verify Monitoring

```bash
kubectl get pods -n monitoring
```

## Step 6: Access the Application

### 6.1 Configure Local DNS

```bash
# Get Minikube IP
MINIKUBE_IP=$(minikube ip)

# Add to /etc/hosts
echo "$MINIKUBE_IP ecommerce.local" | sudo tee -a /etc/hosts
```

### 6.2 Access Application

- **Frontend**: http://ecommerce.local
- **Backend API**: http://ecommerce.local/api
- **API Docs**: http://ecommerce.local/api/docs

### 6.3 Access Monitoring

```bash
# Port-forward Grafana
kubectl port-forward svc/prometheus-grafana 3000:80 -n monitoring

# Port-forward Prometheus
kubectl port-forward svc/prometheus-kube-prometheus-prometheus 9090:9090 -n monitoring
```

- **Grafana**: http://localhost:3000 (admin/prom-operator)
- **Prometheus**: http://localhost:9090

## Step 7: Useful Commands

### Logs

```bash
kubectl logs -f deployment/ecommerce-backend -n ecommerce
kubectl logs -f deployment/ecommerce-frontend -n ecommerce
```

### Shell Access

```bash
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- /bin/bash
```

### Scale

```bash
kubectl scale deployment ecommerce-backend --replicas=5 -n ecommerce
```

### Update Image

```bash
kubectl set image deployment/ecommerce-backend backend=ecommerce-backend:v2 -n ecommerce
```

## Troubleshooting

### Pod Not Starting

```bash
kubectl describe pod <pod-name> -n ecommerce
kubectl logs <pod-name> -n ecommerce
```

### Database Connection Issues

```bash
kubectl exec -it deployment/ecommerce-backend -n ecommerce -- \
  python -c "from app.database import engine; print(engine.execute('SELECT 1').fetchone())"
```

### Ingress Not Working

```bash
kubectl get ingress -n ecommerce
kubectl describe ingress ecommerce-ingress -n ecommerce
minikube addons enable ingress
```

## Cleanup

```bash
# Delete with kubectl
kubectl delete -f k8s/ --recursive -n ecommerce
kubectl delete namespace ecommerce

# Delete with Helm
helm uninstall ecommerce -n ecommerce
helm uninstall prometheus -n monitoring
kubectl delete namespace ecommerce monitoring

# Stop Minikube
minikube stop

# Delete Minikube cluster
minikube delete
```

