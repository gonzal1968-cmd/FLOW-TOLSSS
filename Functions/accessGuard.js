const config = require('../config.json');
const { isUserBlacklisted } = require('./blacklistManager');
const { isMaintenanceActive } = require('./maintenanceManager');
const { BRAND } = require('./uiHelper');

function isOwner(userId) {
    const owners = Array.isArray(config.ownerId) ? config.ownerId : [config.ownerId];
    return owners.includes(userId);
}

/**
 * Bloqueios comuns. Retorna string de error ou null se ok.
 */
function getAccessBlock(userId) {
    if (isUserBlacklisted(userId)) {
        return `Acesso negado no ${BRAND}.`;
    }
    if (isMaintenanceActive() && !isOwner(userId)) {
        return `${BRAND} em mantenimiento. Tente mais tarde.`;
    }
    return null;
}

async function denyIfBlocked(interaction) {
    const block = getAccessBlock(interaction.user.id);
    if (!block) return false;

    if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: block, ephemeral: true }).catch(() => {});
    } else {
        await interaction.reply({ content: block, ephemeral: true }).catch(() => {});
    }
    return true;
}

module.exports = {
    isOwner,
    getAccessBlock,
    denyIfBlocked
};
