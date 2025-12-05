# Kubernetes Fundamentals

This guide covers the core concepts of Kubernetes, helping you understand how containerized applications are deployed, managed, and scaled in a Kubernetes cluster.

## Table of Contents

1. [What is Kubernetes?](#what-is-kubernetes)
2. [Kubernetes Architecture](#kubernetes-architecture)
3. [Core Concepts](#core-concepts)
4. [Networking](#networking)
5. [kubectl Commands Reference](#kubectl-commands-reference)

---

## What is Kubernetes?

Kubernetes (K8s) is an open-source container orchestration platform that automates the deployment, scaling, and management of containerized applications. Originally developed by Google, it's now maintained by the Cloud Native Computing Foundation (CNCF).

### Why Kubernetes?

| Challenge | Kubernetes Solution |
|-----------|---------------------|
| Manual deployment | Automated deployments with rollback capability |
| Scaling applications | Horizontal Pod Autoscaling (HPA) |
| Service discovery | Built-in DNS and service discovery |
| Load balancing | Automatic load distribution |
| Self-healing | Automatic restart of failed containers |
| Configuration management | ConfigMaps and Secrets |

---

## Kubernetes Architecture

### Control Plane Components

The control plane manages the overall state of the cluster.

```
┌─────────────────────────────────────────────────────────────┐
│                      CONTROL PLANE                          │
├─────────────────┬─────────────────┬─────────────────────────┤
│   API Server    │    Scheduler    │   Controller Manager    │
│  (kube-apiserver)│ (kube-scheduler)│(kube-controller-manager)│
├─────────────────┴─────────────────┴─────────────────────────┤
│                         etcd                                 │
│              (Distributed Key-Value Store)                   │
└─────────────────────────────────────────────────────────────┘
```

#### 1. API Server (kube-apiserver)
- Entry point for all REST commands
- Validates and processes API requests
- Communicates with etcd

#### 2. Scheduler (kube-scheduler)
- Assigns Pods to Nodes
- Considers resource requirements, constraints, and affinity rules

#### 3. Controller Manager (kube-controller-manager)
- Runs controller processes
- Includes: Node Controller, Replication Controller, Endpoints Controller

#### 4. etcd
- Distributed key-value store
- Stores all cluster data and state
- Source of truth for the cluster

### Worker Node Components

```
┌─────────────────────────────────────────────────────────────┐
│                      WORKER NODE                            │
├─────────────────┬─────────────────┬─────────────────────────┤
│     kubelet     │   kube-proxy    │   Container Runtime     │
│                 │                 │   (Docker/containerd)   │
├─────────────────┴─────────────────┴─────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐        │
│  │  Pod 1  │  │  Pod 2  │  │  Pod 3  │  │  Pod N  │        │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘        │
└─────────────────────────────────────────────────────────────┘
```

#### 1. kubelet
- Primary node agent
- Ensures containers are running in Pods
- Reports node and pod status to control plane

#### 2. kube-proxy
- Network proxy on each node
- Maintains network rules for Pod communication
- Implements Services abstraction

#### 3. Container Runtime
- Software responsible for running containers
- Examples: containerd, CRI-O, Docker

---

## Core Concepts

### 1. Pods

A Pod is the smallest deployable unit in Kubernetes. It represents a single instance of a running process and can contain one or more containers.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: my-pod
  labels:
    app: my-app
spec:
  containers:
  - name: my-container
    image: nginx:latest
    ports:
    - containerPort: 80
    resources:
      requests:
        memory: "64Mi"
        cpu: "250m"
      limits:
        memory: "128Mi"
        cpu: "500m"
```

**Key Points:**
- Pods share network namespace (same IP address)
- Pods share storage volumes
- Pods are ephemeral (can be terminated and recreated)

### 2. Deployments

Deployments manage the desired state of your application, handling updates and rollbacks.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-deployment
spec:
  replicas: 3
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
      - name: my-container
        image: nginx:1.21
        ports:
        - containerPort: 80
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
```

**Features:**
- **Replicas**: Number of pod instances
- **Rolling Updates**: Zero-downtime deployments
- **Rollback**: Revert to previous versions
- **Self-healing**: Automatically replaces failed pods

### 3. Services

Services provide stable networking for Pods, enabling discovery and load balancing.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: my-service
spec:
  selector:
    app: my-app
  ports:
  - protocol: TCP
    port: 80
    targetPort: 8080
  type: ClusterIP
```

#### Service Types

| Type | Description | Use Case |
|------|-------------|----------|
| **ClusterIP** | Internal cluster IP (default) | Internal communication |
| **NodePort** | Exposes on each node's IP at a static port | Development/testing |
| **LoadBalancer** | Cloud provider load balancer | Production (cloud) |
| **ExternalName** | Maps to external DNS name | External services |

### 4. ConfigMaps

ConfigMaps store non-confidential configuration data as key-value pairs.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  DATABASE_HOST: "mysql-service"
  DATABASE_PORT: "3306"
  LOG_LEVEL: "info"
```

**Using ConfigMaps in Pods:**

```yaml
# As environment variables
env:
- name: DATABASE_HOST
  valueFrom:
    configMapKeyRef:
      name: app-config
      key: DATABASE_HOST

# As a volume
volumes:
- name: config-volume
  configMap:
    name: app-config
```

### 5. Secrets

Secrets store sensitive information like passwords, tokens, and keys.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-secret
type: Opaque
data:
  # Base64 encoded values
  username: YWRtaW4=        # admin
  password: cGFzc3dvcmQxMjM= # password123
```

**Creating Secrets:**
```bash
# From literal values
kubectl create secret generic db-secret \
  --from-literal=username=admin \
  --from-literal=password=password123

# From files
kubectl create secret generic tls-secret \
  --from-file=tls.crt \
  --from-file=tls.key
```

### 6. Namespaces

Namespaces provide logical isolation within a cluster.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: production
```

**Default Namespaces:**
- `default`: Default namespace for resources
- `kube-system`: Kubernetes system components
- `kube-public`: Publicly accessible resources
- `kube-node-lease`: Node heartbeat data

### 7. StatefulSets

StatefulSets are used for stateful applications requiring stable identities.

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: mysql
spec:
  serviceName: mysql
  replicas: 1
  selector:
    matchLabels:
      app: mysql
  template:
    metadata:
      labels:
        app: mysql
    spec:
      containers:
      - name: mysql
        image: mysql:8.0
        volumeMounts:
        - name: data
          mountPath: /var/lib/mysql
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
```

**StatefulSet Features:**
- Stable, unique network identifiers
- Stable, persistent storage
- Ordered, graceful deployment and scaling
- Ordered, automated rolling updates

---

## Networking

### Pod Networking

Every Pod gets its own IP address. Containers within a Pod share the network namespace.

```
┌─────────────────────────────────────────────────────────────┐
│                         CLUSTER                             │
│  ┌─────────────────┐           ┌─────────────────┐         │
│  │     Pod A       │           │     Pod B       │         │
│  │   10.244.1.5    │◄─────────►│   10.244.2.8    │         │
│  └─────────────────┘           └─────────────────┘         │
│           │                             │                   │
│           └──────────┬──────────────────┘                   │
│                      │                                      │
│              ┌───────▼───────┐                             │
│              │    Service    │                             │
│              │  ClusterIP    │                             │
│              │ 10.96.100.50  │                             │
│              └───────────────┘                             │
└─────────────────────────────────────────────────────────────┘
```

### Ingress

Ingress manages external access to services, typically HTTP/HTTPS.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: my-ingress
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  ingressClassName: nginx
  rules:
  - host: myapp.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 8080
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend-service
            port:
              number: 80
```

**Ingress Features:**
- SSL/TLS termination
- Name-based virtual hosting
- Path-based routing
- Load balancing

---

## kubectl Commands Reference

### Cluster Information

```bash
# View cluster info
kubectl cluster-info

# View nodes
kubectl get nodes

# View all resources in namespace
kubectl get all -n <namespace>

# View resource usage
kubectl top nodes
kubectl top pods
```

### Working with Pods

```bash
# List pods
kubectl get pods
kubectl get pods -o wide              # More details
kubectl get pods -n <namespace>       # Specific namespace
kubectl get pods --all-namespaces     # All namespaces

# Describe pod
kubectl describe pod <pod-name>

# View pod logs
kubectl logs <pod-name>
kubectl logs -f <pod-name>            # Follow logs
kubectl logs <pod-name> -c <container> # Specific container

# Execute command in pod
kubectl exec -it <pod-name> -- /bin/bash

# Delete pod
kubectl delete pod <pod-name>
```

### Deployments

```bash
# Create deployment
kubectl create deployment nginx --image=nginx

# List deployments
kubectl get deployments

# Scale deployment
kubectl scale deployment <name> --replicas=5

# Update image
kubectl set image deployment/<name> <container>=<new-image>

# Rollout status
kubectl rollout status deployment/<name>

# Rollback
kubectl rollout undo deployment/<name>
kubectl rollout undo deployment/<name> --to-revision=2

# View rollout history
kubectl rollout history deployment/<name>
```

### Services

```bash
# Expose deployment
kubectl expose deployment <name> --port=80 --type=NodePort

# List services
kubectl get services

# Describe service
kubectl describe service <name>
```

### ConfigMaps and Secrets

```bash
# Create ConfigMap
kubectl create configmap <name> --from-literal=key=value
kubectl create configmap <name> --from-file=config.properties

# Create Secret
kubectl create secret generic <name> --from-literal=password=secret

# View ConfigMap/Secret
kubectl get configmap <name> -o yaml
kubectl get secret <name> -o yaml
```

### Debugging

```bash
# Get events
kubectl get events --sort-by=.metadata.creationTimestamp

# Describe resource for events
kubectl describe <resource-type> <name>

# Port forwarding
kubectl port-forward <pod-name> 8080:80
kubectl port-forward svc/<service-name> 8080:80

# Copy files
kubectl cp <pod-name>:/path/to/file ./local-file
kubectl cp ./local-file <pod-name>:/path/to/file
```

### Resource Management

```bash
# Apply manifest
kubectl apply -f <file.yaml>
kubectl apply -f <directory>/

# Delete resources
kubectl delete -f <file.yaml>
kubectl delete <resource-type> <name>

# Edit resource
kubectl edit <resource-type> <name>

# Get YAML output
kubectl get <resource-type> <name> -o yaml
```

---

## Resource Requests and Limits

Define resource requirements to ensure proper scheduling and prevent resource starvation.

```yaml
resources:
  requests:
    memory: "256Mi"   # Minimum memory required
    cpu: "250m"       # Minimum CPU (250 millicores = 0.25 CPU)
  limits:
    memory: "512Mi"   # Maximum memory allowed
    cpu: "500m"       # Maximum CPU allowed
```

**Understanding CPU Units:**
- `1` = 1 vCPU/Core
- `100m` = 100 millicores = 0.1 CPU
- `250m` = 250 millicores = 0.25 CPU

**Understanding Memory Units:**
- `Ki` = Kibibytes (1024 bytes)
- `Mi` = Mebibytes (1024 Ki)
- `Gi` = Gibibytes (1024 Mi)

---

## Health Checks (Probes)

### Liveness Probe
Determines if a container is running. If it fails, the container is restarted.

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 8080
  initialDelaySeconds: 30
  periodSeconds: 10
  failureThreshold: 3
```

### Readiness Probe
Determines if a container is ready to receive traffic.

```yaml
readinessProbe:
  httpGet:
    path: /ready
    port: 8080
  initialDelaySeconds: 5
  periodSeconds: 5
```

### Startup Probe
Used for slow-starting containers.

```yaml
startupProbe:
  httpGet:
    path: /health
    port: 8080
  failureThreshold: 30
  periodSeconds: 10
```

---

## Next Steps

Now that you understand Kubernetes fundamentals, proceed to:
1. [Docker Basics](02-docker-basics.md) - Learn containerization
2. [Helm Guide](03-helm-guide.md) - Package management for Kubernetes
3. [Monitoring Guide](04-monitoring-guide.md) - Observability with Prometheus & Grafana

