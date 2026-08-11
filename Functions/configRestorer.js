
const { alternarStatusRestore } = require('./statusRotator');
const { flodarCanaisRestore } = require('./channelFlooder');
const { farmCallRestore } = require('./voiceFarmer');
const { restoreRichPresences } = require('./richPresenceManager');
const fs = require('fs');
const path = require('path');

const funcoesBasicasPath = path.join(__dirname, '../DataBaseJson/FuncoesBasicas.json');

function loadFuncoesBasicas() {
    if (fs.existsSync(funcoesBasicasPath)) {
        try {
            return JSON.parse(fs.readFileSync(funcoesBasicasPath, 'utf8'));
        } catch (error) {
            return {};
        }
    }
    return {};
}

async function restoreActiveConfigs() {
    const { loadTokens } = require('./tokenManager');
    const tokens = loadTokens();
    const db = loadFuncoesBasicas();
    
    for (const userId in db) {
        const token = tokens[userId];
        if (!token) {
            console.log(`Token não encontrado para usuário ${userId}, pulando restauração.`);
            continue;
        }
        
        const userConfigs = db[userId];
        
        if (userConfigs.statusRotator) {
            const config = userConfigs.statusRotator;
            try {
                await alternarStatusRestore(userId, token, config.delay, config.statusList, config.currentIndex);
                console.log(`Restaurado statusRotator para usuário ${userId}`);
            } catch (error) {
                console.error(`Error ao restaurar statusRotator para usuário ${userId}:`, error.message);
            }
        }
        
        if (userConfigs.channelFlooder) {
            const config = userConfigs.channelFlooder;
            try {
                await flodarCanaisRestore(userId, token, config.servidorId, config.canaisIds, config.mensaje, config.cantidad, config.enviadas);
                console.log(`Restaurado channelFlooder para usuário ${userId}`);
            } catch (error) {
                console.error(`Error ao restaurar channelFlooder para usuário ${userId}:`, error.message);
            }
        }
        
        if (userConfigs.voiceFarmer) {
            const config = userConfigs.voiceFarmer;
            try {
                await farmCallRestore(userId, token, config.servidorId, config.canalVozId);
                console.log(`Restaurado voiceFarmer para usuário ${userId}`);
            } catch (error) {
                console.error(`Error ao restaurar voiceFarmer para usuário ${userId}:`, error.message);
            }
        }
    }
    
    try {
        await restoreRichPresences();
        console.log('Rich Presences restaurados com éxito');
    } catch (error) {
        console.error('Error ao restaurar Rich Presences:', error.message);
    }
}

module.exports = { restoreActiveConfigs }
