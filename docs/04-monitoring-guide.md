# Monitoring Guide

This guide covers observability in Kubernetes using Prometheus for metrics collection and Grafana for visualization.

## Table of Contents

1. [Observability Overview](#observability-overview)
2. [Prometheus](#prometheus)
3. [Grafana](#grafana)
4. [Application Metrics](#application-metrics)
5. [Alerting](#alerting)
6. [Best Practices](#best-practices)

---

## Observability Overview

Observability in Kubernetes consists of three pillars:

```
┌─────────────────────────────────────────────────────────────┐
│                    OBSERVABILITY                            │
├───────────────────┬───────────────────┬─────────────────────┤
│      METRICS      │      LOGS         │      TRACES         │
│   (Prometheus)    │   (ELK/Loki)      │   (Jaeger/Zipkin)   │
├───────────────────┼───────────────────┼─────────────────────┤
│ • CPU/Memory      │ • Application     │ • Request flow      │
│ • Request rates   │   logs            │ • Latency breakdown │
│ • Error rates     │ • Error messages  │ • Service deps      │
│ • Custom metrics  │ • Audit logs      │ • Bottlenecks       │
└───────────────────┴───────────────────┴─────────────────────┘
```

This guide focuses on **Metrics** with Prometheus and Grafana.

---

## Prometheus

Prometheus is an open-source monitoring and alerting toolkit designed for reliability and scalability.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     PROMETHEUS                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │
│  │  Retrieval  │───►│    TSDB     │───►│  HTTP       │     │
│  │  (scraping) │    │  (storage)  │    │  Server     │     │
│  └──────┬──────┘    └─────────────┘    └──────┬──────┘     │
│         │                                      │            │
│         ▼                                      ▼            │
│  ┌─────────────┐                       ┌─────────────┐     │
│  │   Service   │                       │   PromQL    │     │
│  │  Discovery  │                       │   Queries   │     │
│  └─────────────┘                       └─────────────┘     │
└─────────────────────────────────────────────────────────────┘
         │                                      │
         ▼                                      ▼
┌─────────────────┐                    ┌─────────────────┐
│    Targets      │                    │    Grafana      │
│  (apps, nodes)  │                    │  Alertmanager   │
└─────────────────┘                    └─────────────────┘
```

### Key Concepts

| Concept | Description |
|---------|-------------|
| **Metric** | Numeric measurement with a name and labels |
| **Time Series** | Stream of timestamped values for a metric |
| **Label** | Key-value pair for dimensional data |
| **Scrape** | Pulling metrics from targets |
| **Target** | Endpoint exposing metrics |
| **PromQL** | Query language for Prometheus |

### Metric Types

#### 1. Counter
Cumulative metric that only increases (resets on restart).

```python
from prometheus_client import Counter

# Define counter
requests_total = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

# Increment
requests_total.labels(method='GET', endpoint='/api/products', status='200').inc()
```

#### 2. Gauge
Value that can go up and down.

```python
from prometheus_client import Gauge

# Define gauge
active_users = Gauge(
    'active_users',
    'Number of active users'
)

# Set value
active_users.set(42)
active_users.inc()  # Increment
active_users.dec()  # Decrement
```

#### 3. Histogram
Samples observations and counts them in buckets.

```python
from prometheus_client import Histogram

# Define histogram
request_latency = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint'],
    buckets=[0.01, 0.05, 0.1, 0.5, 1.0, 5.0]
)

# Observe value
request_latency.labels(method='GET', endpoint='/api/products').observe(0.045)

# Or use as context manager
with request_latency.labels(method='POST', endpoint='/api/orders').time():
    # ... process request ...
    pass
```

#### 4. Summary
Similar to histogram but calculates quantiles on the client side.

```python
from prometheus_client import Summary

# Define summary
request_size = Summary(
    'http_request_size_bytes',
    'HTTP request size in bytes',
    ['method']
)

# Observe
request_size.labels(method='POST').observe(1024)
```

### PromQL Basics

```promql
# Instant vector - current value
http_requests_total

# Range vector - values over time
http_requests_total[5m]

# Label filtering
http_requests_total{method="GET", status="200"}
http_requests_total{status=~"5.."}  # Regex match

# Rate of increase per second
rate(http_requests_total[5m])

# Increase over time period
increase(http_requests_total[1h])

# Aggregation
sum(http_requests_total)
sum by (method) (http_requests_total)
avg by (instance) (node_cpu_seconds_total)

# Histogram quantile (95th percentile)
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))

# Arithmetic
http_requests_total / http_requests_total offset 1h

# Comparison
http_requests_total > 100
```

### ServiceMonitor (Prometheus Operator)

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: ecommerce-backend
  namespace: monitoring
  labels:
    app: ecommerce
spec:
  selector:
    matchLabels:
      app: ecommerce-backend
  namespaceSelector:
    matchNames:
      - ecommerce
  endpoints:
    - port: http
      path: /metrics
      interval: 30s
      scrapeTimeout: 10s
```

### Prometheus Configuration

```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

rule_files:
  - /etc/prometheus/rules/*.yml

scrape_configs:
  # Prometheus self-monitoring
  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']

  # Kubernetes nodes
  - job_name: 'kubernetes-nodes'
    kubernetes_sd_configs:
      - role: node
    relabel_configs:
      - source_labels: [__address__]
        regex: (.+):(.+)
        target_label: __address__
        replacement: ${1}:9100

  # Kubernetes pods with prometheus.io annotations
  - job_name: 'kubernetes-pods'
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
        action: keep
        regex: true
      - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
        action: replace
        target_label: __metrics_path__
        regex: (.+)
      - source_labels: [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
        action: replace
        regex: ([^:]+)(?::\d+)?;(\d+)
        replacement: $1:$2
        target_label: __address__
```

---

## Grafana

Grafana is an open-source visualization and analytics platform.

### Dashboard JSON Structure

```json
{
  "dashboard": {
    "title": "E-Commerce Application",
    "tags": ["ecommerce", "fastapi"],
    "timezone": "browser",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "gridPos": { "x": 0, "y": 0, "w": 12, "h": 8 },
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "{{method}} {{endpoint}}"
          }
        ]
      }
    ],
    "templating": {
      "list": [
        {
          "name": "namespace",
          "type": "query",
          "query": "label_values(http_requests_total, namespace)"
        }
      ]
    }
  }
}
```

### Common Dashboard Panels

#### 1. Request Rate

```promql
# Total requests per second
sum(rate(http_requests_total[5m]))

# Requests per second by endpoint
sum by (endpoint) (rate(http_requests_total[5m]))
```

#### 2. Error Rate

```promql
# Error percentage
sum(rate(http_requests_total{status=~"5.."}[5m])) 
/ 
sum(rate(http_requests_total[5m])) * 100

# Errors by endpoint
sum by (endpoint) (rate(http_requests_total{status=~"5.."}[5m]))
```

#### 3. Latency

```promql
# Average latency
rate(http_request_duration_seconds_sum[5m]) 
/ 
rate(http_request_duration_seconds_count[5m])

# 95th percentile latency
histogram_quantile(0.95, 
  sum by (le) (rate(http_request_duration_seconds_bucket[5m]))
)

# Latency by endpoint
histogram_quantile(0.95, 
  sum by (endpoint, le) (rate(http_request_duration_seconds_bucket[5m]))
)
```

#### 4. Resource Usage

```promql
# CPU usage percentage
100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# Memory usage percentage
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# Pod CPU usage
sum by (pod) (rate(container_cpu_usage_seconds_total[5m]))

# Pod memory usage
sum by (pod) (container_memory_working_set_bytes)
```

### Grafana ConfigMap for Dashboards

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-dashboards
  namespace: monitoring
  labels:
    grafana_dashboard: "1"
data:
  ecommerce-dashboard.json: |
    {
      "annotations": {
        "list": []
      },
      "title": "E-Commerce Application",
      "uid": "ecommerce-app",
      "version": 1,
      "panels": [
        {
          "title": "Request Rate",
          "type": "stat",
          "gridPos": { "x": 0, "y": 0, "w": 6, "h": 4 },
          "targets": [
            {
              "expr": "sum(rate(http_requests_total[5m]))",
              "refId": "A"
            }
          ],
          "fieldConfig": {
            "defaults": {
              "unit": "reqps"
            }
          }
        },
        {
          "title": "Error Rate",
          "type": "stat",
          "gridPos": { "x": 6, "y": 0, "w": 6, "h": 4 },
          "targets": [
            {
              "expr": "sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m])) * 100",
              "refId": "A"
            }
          ],
          "fieldConfig": {
            "defaults": {
              "unit": "percent",
              "thresholds": {
                "steps": [
                  { "color": "green", "value": null },
                  { "color": "yellow", "value": 1 },
                  { "color": "red", "value": 5 }
                ]
              }
            }
          }
        }
      ]
    }
```

---

## Application Metrics

### FastAPI with Prometheus

```python
# app/metrics.py
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
import time

# Define metrics
REQUEST_COUNT = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

REQUEST_LATENCY = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency in seconds',
    ['method', 'endpoint'],
    buckets=[0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0, 7.5, 10.0]
)

REQUESTS_IN_PROGRESS = Gauge(
    'http_requests_in_progress',
    'Number of HTTP requests in progress',
    ['method', 'endpoint']
)

# Business metrics
ORDERS_TOTAL = Counter(
    'orders_total',
    'Total number of orders',
    ['status']
)

CART_ITEMS = Gauge(
    'cart_items_total',
    'Total items in all carts'
)

ACTIVE_USERS = Gauge(
    'active_users',
    'Number of active users'
)


class PrometheusMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        method = request.method
        endpoint = request.url.path
        
        # Skip metrics endpoint
        if endpoint == '/metrics':
            return await call_next(request)
        
        REQUESTS_IN_PROGRESS.labels(method=method, endpoint=endpoint).inc()
        
        start_time = time.time()
        response = await call_next(request)
        duration = time.time() - start_time
        
        status = str(response.status_code)
        
        REQUEST_COUNT.labels(method=method, endpoint=endpoint, status=status).inc()
        REQUEST_LATENCY.labels(method=method, endpoint=endpoint).observe(duration)
        REQUESTS_IN_PROGRESS.labels(method=method, endpoint=endpoint).dec()
        
        return response


def metrics_endpoint():
    """Endpoint to expose Prometheus metrics"""
    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST
    )
```

### Using prometheus-fastapi-instrumentator

```python
# app/main.py
from fastapi import FastAPI
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI()

# Initialize instrumentator
instrumentator = Instrumentator(
    should_group_status_codes=False,
    should_ignore_untemplated=True,
    should_respect_env_var=True,
    should_instrument_requests_inprogress=True,
    excluded_handlers=["/metrics", "/health"],
    inprogress_name="http_requests_inprogress",
    inprogress_labels=True,
)

# Add default metrics
instrumentator.add(
    metrics.default_metrics()
).add(
    metrics.latency_histogram()
).add(
    metrics.request_size_histogram()
).add(
    metrics.response_size_histogram()
)

# Instrument app and expose metrics
instrumentator.instrument(app).expose(app, endpoint="/metrics")
```

---

## Alerting

### Alert Rules

```yaml
# prometheus-rules.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: ecommerce-alerts
  namespace: monitoring
spec:
  groups:
    - name: ecommerce.rules
      rules:
        # High error rate
        - alert: HighErrorRate
          expr: |
            sum(rate(http_requests_total{status=~"5.."}[5m])) 
            / 
            sum(rate(http_requests_total[5m])) > 0.05
          for: 5m
          labels:
            severity: critical
          annotations:
            summary: "High error rate detected"
            description: "Error rate is {{ $value | humanizePercentage }} over the last 5 minutes"

        # High latency
        - alert: HighLatency
          expr: |
            histogram_quantile(0.95, 
              sum by (le) (rate(http_request_duration_seconds_bucket[5m]))
            ) > 1
          for: 5m
          labels:
            severity: warning
          annotations:
            summary: "High latency detected"
            description: "95th percentile latency is {{ $value | humanizeDuration }}"

        # Pod not ready
        - alert: PodNotReady
          expr: |
            kube_pod_status_ready{condition="true", namespace="ecommerce"} == 0
          for: 5m
          labels:
            severity: warning
          annotations:
            summary: "Pod not ready"
            description: "Pod {{ $labels.pod }} in namespace {{ $labels.namespace }} is not ready"

        # High memory usage
        - alert: HighMemoryUsage
          expr: |
            container_memory_working_set_bytes{namespace="ecommerce"} 
            / 
            container_spec_memory_limit_bytes{namespace="ecommerce"} > 0.9
          for: 5m
          labels:
            severity: warning
          annotations:
            summary: "High memory usage"
            description: "Container {{ $labels.container }} is using {{ $value | humanizePercentage }} of memory limit"

        # Database connection issues
        - alert: DatabaseConnectionFailure
          expr: mysql_up == 0
          for: 1m
          labels:
            severity: critical
          annotations:
            summary: "Database connection failure"
            description: "Cannot connect to MySQL database"
```

### Alertmanager Configuration

```yaml
# alertmanager.yml
global:
  resolve_timeout: 5m
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_from: 'alerts@example.com'
  smtp_auth_username: 'alerts@example.com'
  smtp_auth_password: 'password'

route:
  group_by: ['alertname', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'default'
  routes:
    - match:
        severity: critical
      receiver: 'critical-alerts'
    - match:
        severity: warning
      receiver: 'warning-alerts'

receivers:
  - name: 'default'
    email_configs:
      - to: 'team@example.com'

  - name: 'critical-alerts'
    email_configs:
      - to: 'oncall@example.com'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/xxx/xxx/xxx'
        channel: '#critical-alerts'
        title: '{{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'

  - name: 'warning-alerts'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/xxx/xxx/xxx'
        channel: '#alerts'

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname']
```

---

## Best Practices

### 1. Metric Naming Conventions

```
# Format: <namespace>_<name>_<unit>
# Examples:
http_requests_total              # Counter
http_request_duration_seconds    # Histogram
node_memory_bytes                # Gauge

# Use base units
_seconds (not _milliseconds)
_bytes (not _kilobytes)
_total (for counters)
```

### 2. Use Labels Wisely

```python
# GOOD - Low cardinality labels
REQUEST_COUNT.labels(method='GET', status='200', endpoint='/api/products')

# BAD - High cardinality labels (user IDs, request IDs)
REQUEST_COUNT.labels(user_id='12345', request_id='abc-123')  # Don't do this!
```

### 3. RED Method for Services

| Metric | Description | PromQL |
|--------|-------------|--------|
| **R**ate | Requests per second | `rate(http_requests_total[5m])` |
| **E**rrors | Error rate | `rate(http_requests_total{status=~"5.."}[5m])` |
| **D**uration | Request latency | `histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))` |

### 4. USE Method for Resources

| Metric | Description |
|--------|-------------|
| **U**tilization | % time resource is busy |
| **S**aturation | Amount of work queued |
| **E**rrors | Error events |

### 5. Golden Signals

1. **Latency** - Time to service a request
2. **Traffic** - Demand on the system
3. **Errors** - Rate of failed requests
4. **Saturation** - How "full" the service is

---

## Quick Reference

### Useful PromQL Queries

```promql
# Request rate by service
sum by (service) (rate(http_requests_total[5m]))

# Error budget (99.9% SLO)
1 - (
  sum(rate(http_requests_total{status=~"5.."}[30d])) 
  / 
  sum(rate(http_requests_total[30d]))
)

# Availability
sum(rate(http_requests_total{status!~"5.."}[5m])) 
/ 
sum(rate(http_requests_total[5m]))

# Top 5 endpoints by request count
topk(5, sum by (endpoint) (rate(http_requests_total[5m])))

# Slowest endpoints (p99)
topk(5, 
  histogram_quantile(0.99, 
    sum by (endpoint, le) (rate(http_request_duration_seconds_bucket[5m]))
  )
)
```

---

## Next Steps

Proceed to [Deployment Walkthrough](05-deployment-walkthrough.md) to deploy the complete stack.

