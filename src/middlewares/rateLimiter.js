const rateLimit = require('express-rate-limit');

// Rate Limiter general basado en el tope de 35 usuarios concurrentes de las pruebas de estrés
const apiRateLimiter = rateLimit({
    windowMs: 60 * 1000, // Ventana de 1 minuto
    max: 140,            // Hasta 140 peticiones/min (~35 alumnos ejecutando su flujo de 4 pasos)
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        console.warn(`🟠 [RATE LIMITER] Límite de tasa excedido desde IP: ${req.ip} en ${req.originalUrl}`);
        return res.status(429).json({
            error: 'Rate Limit excedido: demasiadas solicitudes en poco tiempo. Intenta nuevamente en 1 minuto.',
            limitePorMinuto: 140
        });
    }
});

// Rate Limiter específico para solicitud de OTP (protección contra abuso / fuerza bruta)
const otpRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 35,             // Máximo 35 solicitudes OTP por minuto (tope concurrente de alumnos)
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        console.warn(`🟠 [RATE LIMITER OTP] Límite OTP excedido desde IP: ${req.ip}`);
        return res.status(429).json({
            error: 'Demasiadas solicitudes de código OTP. Espera 1 minuto antes de volver a intentar.',
            limitePorMinuto: 35
        });
    }
});

module.exports = { apiRateLimiter, otpRateLimiter };