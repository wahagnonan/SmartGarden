# SmartGarden

Système de monitoring et d'automatisation pour serres agricoles. Backend Django REST + Frontend Next.js.

## Architecture

```
┌─────────────┐     HTTP      ┌──────────────┐     MQTT      ┌─────────────┐
│  Frontend   │ ────────────→ │   Backend    │ ←─────────── │   IoT       │
│  Next.js    │ ←──────────── │  Django/DRF  │ ───────────→ │   Devices   │
│  port 3000  │     JSON      │  port 8000   │   commandes   │  ESP32/etc  │
└─────────────┘               └──────────────┘               └─────────────┘
                                   │
                                   ▼
                              ┌──────────┐
                              │ SQLite   │
                              │ (dev)    │
                              └──────────┘
```

## Stack technique

| Couche       | Technologie                    |
|-------------|--------------------------------|
| Backend      | Python 3, Django 6, DRF        |
| Frontend     | Next.js 16, React 19, Tailwind 4 |
| BDD          | SQLite (dev), PostgreSQL (prod) |
| Auth         | JWT (access + refresh HTTP-only cookie) |
| MQTT         | Eclipse Paho, broker Mosquitto |

---

## Installation

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Variables d'environnement

**Backend** (`.env`) :

| Variable              | Défaut              | Description |
|-----------------------|---------------------|-------------|
| `DJANGO_SECRET_KEY`   | (dev key)           | Clé secrète Django |
| `DJANGO_ENV`          | `development`       | Environnement (`development` ou `production`) |
| `ALLOWED_HOSTS`       | —                    | Hôtes Django autorisés en production |
| `POSTGRES_DB`         | —                    | Nom de la base PostgreSQL |
| `POSTGRES_USER`       | —                    | Utilisateur PostgreSQL |
| `POSTGRES_PASSWORD`   | —                    | Mot de passe PostgreSQL |
| `POSTGRES_HOST`       | —                    | Hôte PostgreSQL |
| `POSTGRES_PORT`       | `5432`               | Port PostgreSQL |
| `CORS_ORIGINS`        | —                    | Origines frontend autorisées en production |
| `MQTT_BROKER_HOST`    | `localhost`         | Adresse du broker MQTT |
| `MQTT_BROKER_PORT`    | `1883`              | Port du broker MQTT |
| `MQTT_TOPIC_PREFIX`   | `smartgarden`       | Préfixe des topics |
| `FRONTEND_URL`        | `http://localhost:3000` | URL du frontend |

**Frontend** (`.env`) :

| Variable                 | Défaut | Description |
|--------------------------|--------|-------------|
| `NEXT_PUBLIC_API_URL`    | `http://localhost:8000` | URL du backend |

---

## API REST

### Authentification

| Méthode | Endpoint                  | Description |
|---------|---------------------------|-------------|
| POST    | `/api/users/register/`    | Créer un compte |
| POST    | `/api/users/token/`       | Connexion (username + password) → access token + refresh cookie |
| POST    | `/api/users/token/refresh/` | Rafraîchir le token (via cookie) |
| POST    | `/api/users/logout/`      | Déconnexion (blackliste le refresh token) |
| GET     | `/api/users/me/`          | Profil utilisateur connecté |

### Serres

Tous les endpoints nécessitent un JWT dans l'en-tête `Authorization: Bearer <token>`.

| Méthode | Endpoint                          | Description |
|---------|-----------------------------------|-------------|
| GET     | `/api/greenhouses/`               | Liste des serres de l'utilisateur |
| POST    | `/api/greenhouses/`               | Créer une serre (génère un `pairing_code`) |
| GET     | `/api/greenhouses/{id}/`          | Détail d'une serre |
| PATCH   | `/api/greenhouses/{id}/`          | Modifier une serre |
| DELETE  | `/api/greenhouses/{id}/`          | Supprimer une serre |

**Créer une serre :**
```json
{
  "name": "Serre principale",
  "location": "Jardin arrière"
}
```

**Réponse :**
```json
{
  "id": "3a1f2b8e-...",
  "name": "Serre principale",
  "location": "Jardin arrière",
  "pairing_code": "SG-A91B22CD",
  "is_active": true,
  "created_at": "2026-06-09T...",
  "updated_at": "2026-06-09T..."
}
```

### Appairage capteur

| Méthode | Endpoint                    | Description |
|---------|-----------------------------|-------------|
| POST    | `/api/iot/pair-device/`     | Enrôler un capteur dans une serre |

```json
{
  "pairing_code": "SG-A91B22CD",
  "device_id": "esp32-001",
  "sensor_type": "multi_sensor"
}
```

Types de capteurs : `multi_sensor`, `temperature`, `ph`, `humidity`, `soil_humidity`, `luminosity`, `gas`, `water_level`.

### Mesures

| Méthode | Endpoint                        | Description |
|---------|---------------------------------|-------------|
| GET     | `/api/readings/`                | Toutes les mesures |
| GET     | `/api/readings/latest/`         | Dernière mesure par capteur |
| GET     | `/api/readings/latest/?greenhouse_id={id}` | Filtrer par serre |

### Capteurs

| Méthode | Endpoint                               | Description |
|---------|----------------------------------------|-------------|
| GET     | `/api/devices/`                        | Liste des capteurs |
| GET     | `/api/devices/?greenhouse_id={id}`     | Capteurs d'une serre |

### Règles d'automatisation

| Méthode | Endpoint           | Description |
|---------|--------------------|-------------|
| GET     | `/api/rules/`      | Liste des règles |
| POST    | `/api/rules/`      | Créer une règle |
| PATCH   | `/api/rules/{id}/` | Modifier une règle |
| DELETE  | `/api/rules/{id}/` | Supprimer une règle |

```json
{
  "greenhouse": "3a1f2b8e-...",
  "metric": "soil_humidity",
  "operator": "<",
  "threshold": 35,
  "action": "start_pump"
}
```

Métriques : `temperature`, `ph`, `humidity`, `soil_humidity`, `luminosity`, `gas_state`, `water_level`.
Opérateurs : `<`, `>`, `<=`, `>=`, `==`.
Actions : `start_pump`, `stop_pump`, `start_fan`, `stop_fan`, `turn_light_on`, `turn_light_off`, `send_alert`.

---

## Protocole MQTT — Documentation IoT

### Flux d'appairage

```
1. Utilisateur crée une serre → reçoit un pairing_code (ex: "SG-A91B22CD")
2. L'ingénieur IoT configure ce code sur l'appareil
3. L'appareil appelle POST /api/iot/pair-device/ avec le code
4. Django associe device_id → serre
5. L'appareil envoie ses données MQTT
```

### Topics MQTT

| Topic                              | Direction        | Description |
|------------------------------------|------------------|-------------|
| `smartgarden/devices/{id}/data`    | Device → Backend | Envoi des mesures |
| `smartgarden/devices/{id}/commands`| Backend → Device | Réception des commandes |

Le topic est basé sur le `device_id`, pas sur le nom de la serre.

### Format des données capteur → backend

```json
{
  "device_id": "esp32-001",
  "temperature": 27.5,
  "ph": 6.8,
  "humidity": 72,
  "soil_humidity": 43.5,
  "luminosity": 850,
  "gas_state": 0,
  "water_level": 75
}
```

Tous les champs sont optionnels sauf `device_id`.

### Format des commandes backend → device

```json
{
  "action": "start_pump",
  "reason": "soil_humidity_below_threshold",
  "timestamp": "2026-06-09T14:00:00+00:00"
}
```

### Lancer le listener MQTT

```bash
cd backend
source venv/bin/activate
python manage.py mqtt_listener
```

Nécessite un broker MQTT (Mosquitto) accessible.

---

## Modèles de données

```
User 1 ──── N Serres
Serre 1 ──── N Capteurs (SensorDevice)
Capteur 1 ──── N Mesures (SensorReading)
Serre 1 ──── N Règles (AutomationRule)
```

---

## Commandes Django

```bash
python manage.py check                  # Vérifier la configuration
python manage.py showmigrations         # État des migrations
python manage.py migrate                # Appliquer les migrations
python manage.py makemigrations         # Créer des migrations
python manage.py mqtt_listener          # Lancer le listener MQTT
python manage.py createsuperuser        # Créer un admin
```

---

## Développement

```bash
# Terminal 1 - Backend
cd backend && source venv/bin/activate && python manage.py runserver

# Terminal 2 - Frontend
cd frontend && node node_modules/next/dist/bin/next dev

# Terminal 3 - MQTT (si broker dispo)
cd backend && source venv/bin/activate && python manage.py mqtt_listener
```
