// src/routes/api.routes.js
const express = require('express');
const multer = require('multer');
const router = express.Router();
const { verificarRol } = require('../middlewares/auth.middleware');
const { aforoBreaker, obtenerEstadoCircuito } = require('../middlewares/circuitBreaker');
const { apiRateLimiter, otpRateLimiter } = require('../middlewares/rateLimiter');

// Importar controladores
const authController = require('../modules/auth/auth.controller');
const reservasController = require('../modules/reservas/reservas.controller');
const adminController = require('../modules/admin/admin.controller');

// Aplicar Rate Limiter general a toda la API
router.use(apiRateLimiter);

// Configuración en memoria para recepción de archivos CSV (límite 2 MB)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }
});

/**
 * ==========================================
 * RUTAS PÚBLICAS: AUTENTICACIÓN
 * ==========================================
 */
router.post('/auth/solicitar-otp', otpRateLimiter, authController.solicitarOtp);
router.post('/auth/verificar-otp', authController.verificarOtp);

/**
 * ==========================================
 * RESILIENCIA Y CIRCUIT BREAKER (MONITOREO)
 * ==========================================
 */
router.get('/health/circuit', (req, res) => {
    return res.status(200).json(obtenerEstadoCircuito());
});

router.post('/health/circuit-test', async (req, res) => {
    const { simularFallo = false } = req.body || {};
    const resultado = await aforoBreaker.fire({
        consultarFn: adminController.consultarAforoDesdeBd,
        simularFallo
    });
    const estado = obtenerEstadoCircuito().estado;

    return res.status(resultado.fallback ? 503 : 200).json({
        estadoCircuito: estado,
        resultado
    });
});

/**
 * =================================================================
 * RUTAS PROTEGIDAS CON AUTENTICACIÓN JWT Y CONTROL DE ROLES
 * =================================================================
 */

// 1. Garita, Aforo Operativo y Espacios
router.get('/garita/espacios', verificarRol(['ESTUDIANTE', 'GARITA', 'ADMIN']), reservasController.obtenerEspaciosGarita);
router.post('/garita/registrar-ingreso', verificarRol(['GARITA', 'ADMIN']), reservasController.registrarIngresoVehiculo);
router.post('/garita/registrar-salida', verificarRol(['GARITA', 'ADMIN']), reservasController.registrarSalidaVehiculo);
router.post('/garita/bloqueo-diario', verificarRol(['GARITA', 'ADMIN']), adminController.registrarBloqueoGarita);

// 2. Reservas de Estudiantes
router.post('/reservas/crear', verificarRol(['ESTUDIANTE']), reservasController.crearReservaAlumno);
router.post('/reservas/cancelar', verificarRol(['ESTUDIANTE']), reservasController.cancelarReservaAlumno);
router.get('/reservas/mis-reservas', verificarRol(['ESTUDIANTE', 'ADMIN']), reservasController.listarMisReservas);

// 3. Administración UTP 
router.get('/admin/aforo', verificarRol(['ESTUDIANTE', 'ADMIN', 'GARITA']), adminController.obtenerAforo);
router.put('/admin/aforo', verificarRol(['ADMIN']), adminController.configurarAforoMensual);
router.post('/admin/garitas', verificarRol(['ADMIN']), adminController.registrarGarita);
router.get('/admin/garitas', verificarRol(['ADMIN']), adminController.obtenerGaritas);
router.post('/admin/estudiantes/csv', verificarRol(['ADMIN']), upload.single('archivoCsv'), adminController.subirPadronAlumnos);

module.exports = router;