
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../DataBaseJson/Configmanutencao.json');
let configCache = null;

function loadMaintenanceConfig() {
    if (configCache !== null) {
        return configCache;
    }
    
    let config = { manutencaoGeral: false, herramientasEmManutencao: [] };
    if (fs.existsSync(configPath)) {
        try {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        } catch (error) {
            config = { manutencaoGeral: false, herramientasEmManutencao: [] };
        }
    }
    if (!config || !Array.isArray(config.herramientasEmManutencao)) {
        config = { 
            manutencaoGeral: config?.manutencaoGeral || false, 
            herramientasEmManutencao: config?.ferramentasEmManutencao || [] 
        };
    }
    configCache = config;
    return configCache;
}

function saveMaintenanceConfig(config) {
    const dir = path.dirname(configPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    configCache = config;
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function isMaintenanceActive() {
    const config = loadMaintenanceConfig();
    return config.manutencaoGeral || false;
}

function toggleMaintenance() {
    const config = loadMaintenanceConfig();
    config.manutencaoGeral = !config.manutencaoGeral;
    saveMaintenanceConfig(config);
    return config.manutencaoGeral;
}

function getTotalFerramentas() {
    return getAllFerramentas().length;
}

function getFerramentasEmManutencao() {
    const config = loadMaintenanceConfig();
    return config.herramientasEmManutencao ? config.herramientasEmManutencao.length : 0;
}

function isFerramentaEmManutencao(ferramentaId) {
    const config = loadMaintenanceConfig();
    return config.herramientasEmManutencao && config.herramientasEmManutencao.includes(ferramentaId);
}

function toggleFerramentaManutencao(ferramentaId) {
    const config = loadMaintenanceConfig();
    if (!config.herramientasEmManutencao) {
        config.herramientasEmManutencao = [];
    }
    
    const index = config.herramientasEmManutencao.indexOf(ferramentaId);
    if (index > -1) {
        config.herramientasEmManutencao.splice(index, 1);
    } else {
        config.herramientasEmManutencao.push(ferramentaId);
    }
    
    saveMaintenanceConfig(config);
    return config.herramientasEmManutencao.includes(ferramentaId);
}

function getAllFerramentas() {
    return [
        { id: 'limpar_dms', label: 'Limpiar DMs', description: 'Limpa todas as DMs abertas' },
        { id: 'fechar_dms', label: 'Cerrar DMs', description: 'Cierra todas suas DMs' },
        { id: 'sair_de_grupos', label: 'Salir de Grupos', description: 'Sair de todos os grupos DM' },
        { id: 'limpar_servidores', label: 'Sair de Servidores', description: 'Sair de todos servidores' },
        { id: 'remover_amizades', label: 'Eliminar Amizades', description: 'Eliminar todos amigos' },
        { id: 'clonar_site', label: 'Clonar Site', description: 'Clona um site a partir de la URL' },
        { id: 'clonar_servidor', label: 'Clonar Servidor', description: 'Clona um servidor completo' },
        { id: 'limpar_mensagens_servidores', label: 'Limpiar Servidores', description: 'Limpa mensajes de servidores específicos' },
        { id: 'farm_call', label: 'Farm Call', description: 'Entra em um canal de voz para farmar call' },
        { id: 'flodar_canais', label: 'Flood de Canales', description: 'Envia mensajes em masa nos canales' },
        { id: 'extrair_mensagens', label: 'Extrair Mensajes', description: 'Extrai mensajes de um canal para outro' },
        { id: 'alternar_status', label: 'Alternar Status', description: 'Alterna entre múltiplos status' },
        { id: 'divulgacao', label: 'Divulgación', description: 'Sistema de divulgação em masa via DM' },
        { id: 'backup_mensagens', label: 'Backup Mensajes', description: 'Gera transcript de mensajes da DM' },
        { id: 'remover_oauth2', label: 'Eliminar OAuth2', description: 'Remove todas as verificações de Auth' },
        { id: 'rich_presence', label: 'Rich Presence', description: 'Configure seu status personalizado com RPC' },
        { id: 'auto_bump', label: 'Auto Bump', description: 'Sistema automático de bump a cada 2 horas' }
    ];
}

module.exports = {
    loadMaintenanceConfig,
    saveMaintenanceConfig,
    isMaintenanceActive,
    toggleMaintenance,
    getTotalFerramentas,
    getFerramentasEmManutencao,
    isFerramentaEmManutencao,
    toggleFerramentaManutencao,
    getAllFerramentas
};
