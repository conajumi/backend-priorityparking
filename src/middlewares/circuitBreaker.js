const CircuitBreaker = require('opossum');

const LIMITE_USUARIOS_CONCURRENTES = 35; // Límite hallado en pruebas de estrés (50% de 70 plazas)
let peticionesActivas = 0;
let ultimoAforoCache = null;

function guardarAforoEnCache(datosAforo) {
    if (datosAforo && typeof datosAforo === 'object') {
        ultimoAforoCache = {
            ...datosAforo,
            cacheActualizadoEn: new Date().toISOString()
        };
    }
}

async function ejecutarConsultaAforoProtegida({ consultarFn, simularFallo = false }) {
    if (simularFallo === true) {
        throw new Error('Caída o sobrecarga simulada en el servicio de Aforo');
    }

    if (peticionesActivas >= LIMITE_USUARIOS_CONCURRENTES) {
        throw new Error(`Límite de capacidad excedido (${LIMITE_USUARIOS_CONCURRENTES} usuarios concurrentes)`);
    }

    peticionesActivas++;
    try {
        const resultado = await consultarFn();
        guardarAforoEnCache(resultado);
        return resultado;
    } finally {
        peticionesActivas--;
    }
}

const aforoBreaker = new CircuitBreaker(ejecutarConsultaAforoProtegida, {
    timeout: 3000,               // Si la BD tarda > 3s por sobrecarga, cuenta como fallo
    errorThresholdPercentage: 50,
    volumeThreshold: 3,          // Al 3er fallo/sobrecarga abre el circuito (OPEN)
    resetTimeout: 10000,         // A los 10s pasa a HALF-OPEN para probar recuperación
    capacity: LIMITE_USUARIOS_CONCURRENTES
});

aforoBreaker.fallback(() => ({
    fallback: true,
    estadoCircuito: 'OPEN',
    limiteSoportado: LIMITE_USUARIOS_CONCURRENTES,
    mensajeResiliencia: 'Servicio temporalmente sobrecargado o no disponible. Circuit Breaker ABIERTO.'
}));

aforoBreaker.on('open', () => console.warn('🔴 [CIRCUIT BREAKER] Estado: OPEN (Límite/Fallo alcanzado)'));
aforoBreaker.on('halfOpen', () => console.info('🟡 [CIRCUIT BREAKER] Estado: HALF-OPEN'));
aforoBreaker.on('close', () => console.info('🟢 [CIRCUIT BREAKER] Estado: CLOSED'));

function obtenerEstadoCircuito() {
    return {
        servicio: 'Servicio-Aforo-PriorityParking',
        limiteUsuariosConcurrentes: LIMITE_USUARIOS_CONCURRENTES,
        peticionesEnCurso: peticionesActivas,
        estado: aforoBreaker.opened ? 'OPEN' : (aforoBreaker.halfOpen ? 'HALF-OPEN' : 'CLOSED'),
        estadisticas: {
            exitosas: aforoBreaker.stats.successes,
            fallidas: aforoBreaker.stats.failures,
            rechazadasEnOpen: aforoBreaker.stats.rejects,
            fallbacksEjecutados: aforoBreaker.stats.fallbacks
        }
    };
}

module.exports = { aforoBreaker, obtenerEstadoCircuito, LIMITE_USUARIOS_CONCURRENTES };