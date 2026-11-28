const CircuitBreaker = require('opossum');

async function ejecutarServicioOtp({ correo, simularFallo }) {
    if (simularFallo === true) {
        throw new Error('Timeout/Caída en servicio interno de mensajería OTP');
    }
    return {
        ok: true,
        correo,
        canal: 'SMTP/OTP-UTP',
        timestamp: new Date().toISOString()
    };
}

const otpBreaker = new CircuitBreaker(ejecutarServicioOtp, {
    timeout: 3000,
    errorThresholdPercentage: 50,
    volumeThreshold: 3,
    resetTimeout: 10000
});

otpBreaker.fallback((params) => ({
    ok: false,
    fallback: true,
    estadoCircuito: 'OPEN',
    mensaje: 'Circuit Breaker ABIERTO: Usando código OTP de respaldo local (000000) por indisponibilidad del servicio.',
    correo: params.correo
}));

otpBreaker.on('open', () => console.warn('🔴 [CIRCUIT BREAKER] Estado: OPEN'));
otpBreaker.on('halfOpen', () => console.info('🟡 [CIRCUIT BREAKER] Estado: HALF-OPEN'));
otpBreaker.on('close', () => console.info('🟢 [CIRCUIT BREAKER] Estado: CLOSED'));

function obtenerEstadoCircuito() {
    return {
        servicio: 'Servicio-Notificacion-OTP',
        estado: otpBreaker.opened ? 'OPEN' : (otpBreaker.halfOpen ? 'HALF-OPEN' : 'CLOSED'),
        estadisticas: {
            exitosas: otpBreaker.stats.successes,
            fallidas: otpBreaker.stats.failures,
            rechazadasEnOpen: otpBreaker.stats.rejects,
            fallbacksEjecutados: otpBreaker.stats.fallbacks
        }
    };
}

module.exports = { otpBreaker, obtenerEstadoCircuito };