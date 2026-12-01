const cron = require('node-cron');
const { limpiarOtpsExpirados } = require('../modules/auth/auth.service');

function iniciarVerificadorTolerancia() {
    cron.schedule('* * * * *', async () => {
        try {
            const otpsEliminados = await limpiarOtpsExpirados();
            if (otpsEliminados > 0) {
                console.log(`🧹 [OTP] Se limpiaron ${otpsEliminados} registros OTP expirados/antiguos.`);
            }
        } catch (error) {
            console.error('Error en Cron de Mantenimiento:', error.message);
        }
    });
}

module.exports = { iniciarVerificadorTolerancia };