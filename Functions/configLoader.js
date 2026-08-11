const fs = require('fs');
const path = require('path');

let config = {};
const configPath = path.join(__dirname, '../config.json');

if (fs.existsSync(configPath)) {
    try {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch (error) {
        console.error('Error al leer config.json:', error.message);
    }
}

// Priorizar variables de entorno de Railway/Sistema
const finalConfig = {
    token: process.env.DISCORD_TOKEN || config.token || '',
    ownerId: process.env.OWNER_ID ? process.env.OWNER_ID.split(',') : (config.ownerId || [])
};

// Normalizar ownerId a Array
if (typeof finalConfig.ownerId === 'string') {
    finalConfig.ownerId = [finalConfig.ownerId];
}

module.exports = finalConfig;
