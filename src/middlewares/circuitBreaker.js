const CircuitBreaker = require('opossum');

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
        throw new Error('Timeout/Caída simulada en la consulta de aforo hacia PostgreSQL');
    }

    const resultado = await consultarFn();
    guardarAforoEnCache(resultado);
    return resultado;
}

const aforoBreaker = new CircuitBreaker(ejecutarConsultaAforoProtegida, {
    timeout: 3000,
    errorThresholdPercentage: 50,
    volumeThreshold: 3,
    resetTimeout: 10000
});

aforoBreaker.fallback(() => {
    const respaldo = ultimoAforoCache || {
        fecha: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }),
        mesAnio: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }).slice(0, 7),
        capacidadMensual: 70,
        bloqueadosHoy: 0,
        motivoBloqueoHoy: null,
        ocupadosActuales: 0,
        reservasEsperadasHoy: 0,
        disponiblesHoy: 70,
        totalEstudiantesAptos: 0,
        resumenPadronBd: {
            totalProcesados: 0,
            totalAptos: 0,
            noAptosPorDeudaOEstado: 0,
            distribucionPrioridad: {
                altaQuintoSuperior: 0,
                mediaTercioSuperior: 0,
                estandar: 0
            }
        }
    };

    return {
        ...respaldo,
        fallback: true,
        estadoCircuito: 'OPEN',
        origenDatos: ultimoAforoCache ? 'CACHE_MEMORIA_RESPALDO' : 'VALORES_POR_DEFECTO',
        mensajeResiliencia: 'Circuit Breaker ABIERTO: Mostrando último estado de aforo conocido por indisponibilidad temporal de base de datos.'
    };
});

aforoBreaker.on('open', () => console.warn('🔴 [CIRCUIT BREAKER AFORO] Estado: OPEN'));
aforoBreaker.on('halfOpen', () => console.info('🟡 [CIRCUIT BREAKER AFORO] Estado: HALF-OPEN'));
aforoBreaker.on('close', () => console.info('🟢 [CIRCUIT BREAKER AFORO] Estado: CLOSED'));

function obtenerEstadoCircuito() {
    return {
        servicio: 'Servicio-Consulta-Aforo',
        estado: aforoBreaker.opened ? 'OPEN' : (aforoBreaker.halfOpen ? 'HALF-OPEN' : 'CLOSED'),
        tieneCacheRespaldo: Boolean(ultimoAforoCache),
        cacheActualizadoEn: ultimoAforoCache?.cacheActualizadoEn || null,
        estadisticas: {
            exitosas: aforoBreaker.stats.successes,
            fallidas: aforoBreaker.stats.failures,
            rechazadasEnOpen: aforoBreaker.stats.rejects,
            fallbacksEjecutados: aforoBreaker.stats.fallbacks
        }
    };
}

module.exports = { aforoBreaker, obtenerEstadoCircuito };