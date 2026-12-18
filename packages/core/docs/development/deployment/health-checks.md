---
sidebar_position: 7
keywords:
- health check
- kubernetes
- liveness
- readiness
- load balancer
sidebar_label: Health checks
title: Health checks
description: Point load balancers and Kubernetes probes at EventCatalog's health check endpoint.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.25.0" />

EventCatalog has a health check endpoint at `/api/health`. Point your load balancer, Kubernetes probes or container health checks at it, rather than at `/`, so each check doesn't have to render a page.

## What it returns

A `GET` request returns `200` with this JSON body:

```json
{ "status": "ok" }
```

- The response has `Content-Type: application/json` and `Cache-Control: no-store`, so a proxy or CDN never answers with an old copy.
- A `HEAD` request returns `200` with no body, for load balancers that check with `HEAD`.
- When [authentication](/docs/development/authentication/introduction) is on, you don't need to sign in to reach the endpoint. This applies only to `/api/health`. Every other page still needs sign-in.
- If you set a `base` in `eventcatalog.config.js`, the endpoint is under it. For example, with `base: '/catalog'` it's at `/catalog/api/health`.

```bash
curl -i http://localhost:3000/api/health
```

## Server and static builds

- **Server mode** (`output: 'server'`): EventCatalog answers the endpoint on every request.
- **Static mode**: the build writes the endpoint out as a file at `dist/api/health`. Any web server that serves your static files returns `200` for it. The file has no extension, so the content type depends on your web server. Health checks only look at the status code, so this doesn't matter to them.

## Kubernetes

Use the same endpoint for the liveness and readiness probes:

```yaml title="deployment.yaml"
containers:
  - name: eventcatalog
    image: eventcatalog-server
    ports:
      - containerPort: 3000
    livenessProbe:
      httpGet:
        path: /api/health
        port: 3000
      initialDelaySeconds: 10
      periodSeconds: 10
    readinessProbe:
      httpGet:
        path: /api/health
        port: 3000
      periodSeconds: 5
```

## AWS ECS and Application Load Balancers

In the target group settings, set the health check path to `/api/health` and the success code to `200`.

For an ECS container health check, add this to the task definition:

```json title="task-definition.json"
"healthCheck": {
  "command": ["CMD-SHELL", "wget -qO- http://localhost:3000/api/health || exit 1"],
  "interval": 30,
  "timeout": 5,
  "retries": 3
}
```

The command uses `wget`, which the official `node` images (including the Alpine ones) include. If you prefer `curl`, use `curl -f http://localhost:3000/api/health || exit 1`.

## Docker

```dockerfile title="Dockerfile.server"
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1
```
