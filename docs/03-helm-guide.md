# Helm Guide

Helm is the package manager for Kubernetes, making it easy to define, install, and upgrade complex Kubernetes applications.

## Table of Contents

1. [What is Helm?](#what-is-helm)
2. [Helm Architecture](#helm-architecture)
3. [Chart Structure](#chart-structure)
4. [Templating](#templating)
5. [Values and Configuration](#values-and-configuration)
6. [Helm Commands Reference](#helm-commands-reference)
7. [Best Practices](#best-practices)

---

## What is Helm?

Helm helps you manage Kubernetes applications through Helm Charts, which are packages of pre-configured Kubernetes resources.

### Why Helm?

| Challenge | Helm Solution |
|-----------|---------------|
| Managing multiple YAML files | Single chart packages all resources |
| Repeating configurations | Templates with variables |
| Environment differences | Values files for each environment |
| Versioning deployments | Chart versioning and releases |
| Sharing applications | Chart repositories |
| Upgrades and rollbacks | Built-in release management |

### Key Concepts

- **Chart**: A Helm package containing Kubernetes resource definitions
- **Release**: An instance of a chart running in a cluster
- **Repository**: A place to store and share charts
- **Values**: Configuration parameters for customizing charts

---

## Helm Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        HELM CLIENT                          │
│                      (helm commands)                         │
└─────────────────────────┬───────────────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
         ▼                ▼                ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐
│   Charts    │  │   Values    │  │  Kubernetes API     │
│ (templates) │  │   (.yaml)   │  │     Server          │
└─────────────┘  └─────────────┘  └─────────────────────┘
         │                │                │
         └────────────────┼────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │   Rendered Manifests  │
              │   (YAML resources)    │
              └───────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │   Kubernetes Cluster  │
              │   (deployed resources)│
              └───────────────────────┘
```

---

## Chart Structure

A Helm chart has a specific directory structure:

```
mychart/
├── Chart.yaml          # Chart metadata
├── Chart.lock          # Dependencies lock file
├── values.yaml         # Default configuration values
├── values.schema.json  # JSON Schema for values validation (optional)
├── charts/             # Directory for chart dependencies
├── templates/          # Kubernetes manifest templates
│   ├── NOTES.txt       # Post-installation notes
│   ├── _helpers.tpl    # Template helpers
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── configmap.yaml
│   ├── secret.yaml
│   └── tests/          # Test templates
│       └── test-connection.yaml
├── crds/               # Custom Resource Definitions
└── .helmignore         # Files to ignore when packaging
```

### Chart.yaml

```yaml
apiVersion: v2                    # Helm 3 chart API version
name: ecommerce                   # Chart name
description: E-commerce application for Kubernetes learning
type: application                 # 'application' or 'library'
version: 1.0.0                    # Chart version (SemVer)
appVersion: "1.0.0"              # Application version
kubeVersion: ">=1.23.0"          # Compatible Kubernetes versions

# Chart maintainers
maintainers:
  - name: Your Name
    email: your.email@example.com
    url: https://github.com/yourusername

# Keywords for searching
keywords:
  - ecommerce
  - fastapi
  - react

# Project URLs
home: https://github.com/yourusername/ecommerce
sources:
  - https://github.com/yourusername/ecommerce

# Dependencies
dependencies:
  - name: mysql
    version: "9.x.x"
    repository: "https://charts.bitnami.com/bitnami"
    condition: mysql.enabled
```

### values.yaml

```yaml
# Global values
global:
  imageRegistry: ""
  imagePullSecrets: []

# Backend configuration
backend:
  replicaCount: 2
  image:
    repository: ecommerce-backend
    tag: "latest"
    pullPolicy: IfNotPresent
  
  service:
    type: ClusterIP
    port: 8000
  
  resources:
    requests:
      cpu: 100m
      memory: 128Mi
    limits:
      cpu: 500m
      memory: 512Mi
  
  env:
    LOG_LEVEL: "info"

# Frontend configuration
frontend:
  replicaCount: 2
  image:
    repository: ecommerce-frontend
    tag: "latest"
    pullPolicy: IfNotPresent
  
  service:
    type: ClusterIP
    port: 80

# Ingress configuration
ingress:
  enabled: true
  className: nginx
  host: ecommerce.local
  annotations: {}
  tls: []

# MySQL configuration
mysql:
  enabled: true
  auth:
    rootPassword: "rootpassword"
    database: "ecommerce"
    username: "ecommerce"
    password: "ecommerce123"
  primary:
    persistence:
      size: 1Gi
```

---

## Templating

Helm uses Go templates to generate Kubernetes manifests dynamically.

### Basic Template Syntax

```yaml
# templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "ecommerce.fullname" . }}-backend
  labels:
    {{- include "ecommerce.labels" . | nindent 4 }}
    app.kubernetes.io/component: backend
spec:
  replicas: {{ .Values.backend.replicaCount }}
  selector:
    matchLabels:
      {{- include "ecommerce.selectorLabels" . | nindent 6 }}
      app.kubernetes.io/component: backend
  template:
    metadata:
      labels:
        {{- include "ecommerce.selectorLabels" . | nindent 8 }}
        app.kubernetes.io/component: backend
    spec:
      containers:
        - name: backend
          image: "{{ .Values.backend.image.repository }}:{{ .Values.backend.image.tag }}"
          imagePullPolicy: {{ .Values.backend.image.pullPolicy }}
          ports:
            - containerPort: {{ .Values.backend.service.port }}
          env:
            - name: DATABASE_HOST
              value: {{ include "ecommerce.fullname" . }}-mysql
            - name: DATABASE_NAME
              value: {{ .Values.mysql.auth.database }}
            - name: DATABASE_USER
              valueFrom:
                secretKeyRef:
                  name: {{ include "ecommerce.fullname" . }}-secret
                  key: db-username
            - name: DATABASE_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: {{ include "ecommerce.fullname" . }}-secret
                  key: db-password
          {{- with .Values.backend.resources }}
          resources:
            {{- toYaml . | nindent 12 }}
          {{- end }}
          livenessProbe:
            httpGet:
              path: /health
              port: {{ .Values.backend.service.port }}
            initialDelaySeconds: 30
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /health
              port: {{ .Values.backend.service.port }}
            initialDelaySeconds: 5
            periodSeconds: 5
```

### Template Functions

| Function | Description | Example |
|----------|-------------|---------|
| `{{ .Values.key }}` | Access values | `{{ .Values.backend.replicas }}` |
| `{{ .Release.Name }}` | Release name | `{{ .Release.Name }}-app` |
| `{{ .Chart.Name }}` | Chart name | `{{ .Chart.Name }}` |
| `{{ include "name" . }}` | Include template | `{{ include "app.fullname" . }}` |
| `{{ toYaml . }}` | Convert to YAML | `{{ toYaml .Values.resources }}` |
| `{{ nindent n }}` | Indent n spaces | `{{ toYaml . \| nindent 4 }}` |
| `{{ default "val" .x }}` | Default value | `{{ default "nginx" .Values.image }}` |
| `{{ required "msg" .x }}` | Required value | `{{ required "host required" .Values.host }}` |
| `{{ quote .x }}` | Quote value | `{{ quote .Values.name }}` |
| `{{ b64enc .x }}` | Base64 encode | `{{ .Values.password \| b64enc }}` |

### _helpers.tpl

```yaml
# templates/_helpers.tpl

{{/*
Expand the name of the chart.
*/}}
{{- define "ecommerce.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "ecommerce.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "ecommerce.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "ecommerce.labels" -}}
helm.sh/chart: {{ include "ecommerce.chart" . }}
{{ include "ecommerce.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "ecommerce.selectorLabels" -}}
app.kubernetes.io/name: {{ include "ecommerce.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

### Control Structures

```yaml
# If/Else
{{- if .Values.ingress.enabled }}
apiVersion: networking.k8s.io/v1
kind: Ingress
# ...
{{- end }}

# If/Else with operators
{{- if and .Values.ingress.enabled .Values.ingress.tls }}
  tls:
    {{- toYaml .Values.ingress.tls | nindent 4 }}
{{- end }}

# With (change scope)
{{- with .Values.nodeSelector }}
nodeSelector:
  {{- toYaml . | nindent 8 }}
{{- end }}

# Range (iteration)
{{- range .Values.ingress.hosts }}
- host: {{ .host | quote }}
  http:
    paths:
      {{- range .paths }}
      - path: {{ .path }}
        pathType: {{ .pathType }}
        backend:
          service:
            name: {{ .serviceName }}
            port:
              number: {{ .servicePort }}
      {{- end }}
{{- end }}

# Range with index
{{- range $index, $host := .Values.hosts }}
- name: host-{{ $index }}
  value: {{ $host }}
{{- end }}
```

### NOTES.txt

```
# templates/NOTES.txt
🎉 E-Commerce Application Deployed!

1. Get the application URL:
{{- if .Values.ingress.enabled }}
  http://{{ .Values.ingress.host }}
{{- else if contains "NodePort" .Values.frontend.service.type }}
  export NODE_PORT=$(kubectl get --namespace {{ .Release.Namespace }} -o jsonpath="{.spec.ports[0].nodePort}" services {{ include "ecommerce.fullname" . }}-frontend)
  export NODE_IP=$(kubectl get nodes --namespace {{ .Release.Namespace }} -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT
{{- else if contains "ClusterIP" .Values.frontend.service.type }}
  kubectl --namespace {{ .Release.Namespace }} port-forward svc/{{ include "ecommerce.fullname" . }}-frontend 8080:80
  echo http://localhost:8080
{{- end }}

2. Backend API Documentation:
   kubectl --namespace {{ .Release.Namespace }} port-forward svc/{{ include "ecommerce.fullname" . }}-backend 8000:8000
   Open http://localhost:8000/docs

3. Check deployment status:
   kubectl get pods -n {{ .Release.Namespace }} -l "app.kubernetes.io/instance={{ .Release.Name }}"
```

---

## Values and Configuration

### Multiple Values Files

```bash
# Base values
helm install myapp ./mychart -f values.yaml

# Environment-specific overrides
helm install myapp ./mychart -f values.yaml -f values-production.yaml

# Inline overrides
helm install myapp ./mychart --set backend.replicaCount=5
```

### values-production.yaml

```yaml
# Production overrides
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

ingress:
  enabled: true
  host: ecommerce.production.com
  tls:
    - secretName: ecommerce-tls
      hosts:
        - ecommerce.production.com

mysql:
  primary:
    persistence:
      size: 50Gi
```

### Values Schema Validation

```json
{
  "$schema": "http://json-schema.org/schema#",
  "type": "object",
  "required": ["backend", "frontend"],
  "properties": {
    "backend": {
      "type": "object",
      "required": ["replicaCount", "image"],
      "properties": {
        "replicaCount": {
          "type": "integer",
          "minimum": 1
        },
        "image": {
          "type": "object",
          "required": ["repository", "tag"],
          "properties": {
            "repository": { "type": "string" },
            "tag": { "type": "string" }
          }
        }
      }
    }
  }
}
```

---

## Helm Commands Reference

### Repository Management

```bash
# Add repository
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts

# Update repositories
helm repo update

# List repositories
helm repo list

# Search repository
helm search repo mysql
helm search repo mysql --versions

# Remove repository
helm repo remove bitnami
```

### Chart Management

```bash
# Create new chart
helm create mychart

# Lint chart
helm lint ./mychart

# Package chart
helm package ./mychart

# Show chart info
helm show chart ./mychart
helm show values ./mychart
helm show readme ./mychart
helm show all ./mychart

# Template rendering (dry-run)
helm template myrelease ./mychart
helm template myrelease ./mychart -f values-prod.yaml
helm template myrelease ./mychart --debug

# Dependency management
helm dependency list ./mychart
helm dependency update ./mychart
helm dependency build ./mychart
```

### Release Management

```bash
# Install chart
helm install myrelease ./mychart
helm install myrelease ./mychart -n mynamespace --create-namespace
helm install myrelease ./mychart -f custom-values.yaml
helm install myrelease ./mychart --set key=value
helm install myrelease ./mychart --dry-run --debug

# List releases
helm list
helm list -n mynamespace
helm list --all-namespaces

# Get release info
helm get all myrelease
helm get values myrelease
helm get manifest myrelease
helm get notes myrelease
helm get hooks myrelease

# Upgrade release
helm upgrade myrelease ./mychart
helm upgrade myrelease ./mychart -f new-values.yaml
helm upgrade --install myrelease ./mychart  # Install if not exists

# Rollback release
helm rollback myrelease
helm rollback myrelease 1  # Rollback to revision 1

# View release history
helm history myrelease

# Uninstall release
helm uninstall myrelease
helm uninstall myrelease --keep-history  # Keep history for rollback

# Test release
helm test myrelease
```

### Debugging

```bash
# Dry run with debug
helm install myrelease ./mychart --dry-run --debug

# Template specific file
helm template myrelease ./mychart -s templates/deployment.yaml

# Get rendered manifests
helm get manifest myrelease

# Check what would change
helm diff upgrade myrelease ./mychart  # Requires helm-diff plugin
```

---

## Best Practices

### 1. Use Semantic Versioning

```yaml
# Chart.yaml
version: 1.2.3      # Chart version (MAJOR.MINOR.PATCH)
appVersion: "2.0.0" # Application version
```

### 2. Validate Input Values

```yaml
# Use required for mandatory values
image: {{ required "image.repository is required" .Values.image.repository }}

# Use default for optional values
replicas: {{ default 1 .Values.replicas }}
```

### 3. Use Labels Consistently

```yaml
metadata:
  labels:
    app.kubernetes.io/name: {{ include "mychart.name" . }}
    app.kubernetes.io/instance: {{ .Release.Name }}
    app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
    app.kubernetes.io/managed-by: {{ .Release.Service }}
    app.kubernetes.io/component: backend
```

### 4. Document Values

```yaml
# values.yaml

# -- Number of backend replicas
# @default -- 2
backend:
  replicaCount: 2
  
  # -- Container image configuration
  image:
    # -- Image repository
    repository: myapp/backend
    # -- Image tag (defaults to chart appVersion)
    tag: ""
```

### 5. Use Hooks for Lifecycle Events

```yaml
# templates/pre-install-job.yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: {{ include "mychart.fullname" . }}-db-migrate
  annotations:
    "helm.sh/hook": pre-install,pre-upgrade
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": before-hook-creation,hook-succeeded
spec:
  template:
    spec:
      containers:
        - name: migrate
          image: "{{ .Values.backend.image.repository }}:{{ .Values.backend.image.tag }}"
          command: ["python", "manage.py", "migrate"]
      restartPolicy: Never
```

### 6. Include Tests

```yaml
# templates/tests/test-connection.yaml
apiVersion: v1
kind: Pod
metadata:
  name: "{{ include "mychart.fullname" . }}-test-connection"
  labels:
    {{- include "mychart.labels" . | nindent 4 }}
  annotations:
    "helm.sh/hook": test
spec:
  containers:
    - name: wget
      image: busybox
      command: ['wget']
      args: ['{{ include "mychart.fullname" . }}:{{ .Values.service.port }}']
  restartPolicy: Never
```

---

## Next Steps

Now that you understand Helm, proceed to:
1. [Monitoring Guide](04-monitoring-guide.md) - Observability with Prometheus & Grafana
2. [Deployment Walkthrough](05-deployment-walkthrough.md) - Step-by-step deployment

