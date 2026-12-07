# ⚙️ PriorityParking UTP — Backend API REST

Servicio backend de **PriorityParking** encargado de la autenticación por roles, cálculo de prioridad académica, gestión transaccional de reservas, generación de códigos QR y control de resiliencia[cite: 1, 5].

---

## 🌐 Entorno en Producción (Railway)
* **URL Base API:** `https://priorityparking-mvp-production.up.railway.app/api`
* **Frontend Desplegado:** https://ese17rmak.github.io/priorityparking-frontend/login.html

---

## 🛠️ Stack Tecnológico
* **Runtime & Framework:** Node.js v22 LTS + Express.js[cite: 1]
* **Base de Datos & ORM:** PostgreSQL + Prisma ORM
* **Seguridad & Resiliencia:** JWT, bcrypt, Rate Limiter, Bulkhead (connection pooling) y Circuit Breaker[cite: 1, 5]

---

## 🚀 Ejecución en Entorno Local

1. **Clonar el repositorio e instalar dependencias:**
```bash
git clone [https://github.com/conajumi/backend-priorityparking.git](https://github.com/conajumi/backend-priorityparking.git)
cd backend-priorityparking
npm install