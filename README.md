# Лабораторна робота №4

Застосунок продовжує REST API каталогу з лабораторної №1. Односторінковий клієнт виконує CRUD через `/api/items`. Express зберігає записи в PostgreSQL через Sequelize. Окремий контейнер міграції створює схему за моделлю і фіксує версію в `schema_migrations`. Ingress передає `/api` до API, а `/` до клієнта, тому браузер використовує адресу поточного середовища.

## Перевірка та пакування

```powershell
helm lint k8s/webapp --strict
helm template lab4 k8s/webapp -n webapp-lab
helm package k8s/webapp --destination dist
helm show chart dist/webapp-0.1.0.tgz
```

## Локальне розгортання

Потрібні Docker у режимі Linux, kind, Helm та kubectl. Запустіть з кореня проєкту.

```powershell
kind create cluster --name lab4
docker build --provenance=false -t lab4-api:1.0.0 .
docker build --provenance=false -t lab4-frontend:1.0.0 frontend
docker build --provenance=false -f Dockerfile.migration -t lab4-migration:1.0.0 .
kind load docker-image lab4-api:1.0.0 lab4-frontend:1.0.0 lab4-migration:1.0.0 --name lab4
helm upgrade --install traefik traefik --repo https://traefik.github.io/charts --version 37.1.1 -n traefik --create-namespace --set service.type=ClusterIP --wait
helm upgrade --install lab4 dist/webapp-0.1.0.tgz -n webapp-lab --create-namespace --wait --wait-for-jobs --timeout 5m
kubectl -n webapp-lab get deployment,statefulset,job,pvc,ingress,pod
kubectl -n webapp-lab logs job/lab4-migration-1
kubectl -n traefik port-forward svc/traefik 8080:80
```

У браузері відкрийте `http://lab.localhost:8080/`. Перевірте, що запис можна створити, відредагувати й видалити, а перезавантаження сторінки зберігає дані. Запит через контролер можна перевірити командою `curl.exe -H "Host: lab.localhost" http://127.0.0.1:8080/api/items`. На першому встановленні Job має суфікс `-1`; при наступних оновленнях підставте номер ревізії з `helm history lab4 -n webapp-lab`.

PostgreSQL отримує PVC зі стандартного StorageClass кластера. Локальні значення у `values.yaml` призначені для демонстрації. Для іншого середовища задайте `postgres.existingSecret` із ключами `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DATABASE_URL`, а також `ingress.host` та `ingress.className`.

## GitHub Actions

Workflow виконує міграцію двічі для перевірки повторного запуску, запускає CRUD-тест із PostgreSQL і завантажує пакет Helm як артефакт `helm-chart`. Push у репозиторій або ручний запуск публікує три образи в GHCR із тегом SHA коміту. Під час pull request образи лише збираються.

Для встановлення опублікованих образів задайте параметри `api.image`, `frontend.image`, `migration.image` (наприклад, `ghcr.io/owner/repo-api`, `ghcr.io/owner/repo-frontend`, `ghcr.io/owner/repo-migration`) і `imageTag` з потрібним SHA. Для приватних образів створіть Secret у namespace застосунку і передайте його ім’я у `imagePullSecrets` як список об’єктів `name`.
