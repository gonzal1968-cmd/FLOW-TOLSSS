const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');

function getClientIdFromToken(token) {
    try {
        const part = token.split('.')[0];
        return Buffer.from(part, 'base64').toString('utf8');
    } catch {
        return null;
    }
}

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    }
}

const token = config.token;
const clientId = getClientIdFromToken(token);

if (!token || token === 'token do bot') {
    console.error('Configure o token em config.json antes de registrar os comandos.');
    process.exit(1);
}

if (!clientId) {
    console.error('Nao foi possivel obter o clientId a partir do token. Verifique se o token e valido.');
    process.exit(1);
}

const rest = new REST().setToken(token);

(async () => {
    try {
        console.log(`Registrando ${commands.length} comando(s) globalmente...`);
        console.log(`Client ID (obtido do token): ${clientId}`);

        const data = await rest.put(
            Routes.applicationCommands(clientId),
            { body: commands },
        );

        console.log(`${data.length} comando(s) registrado(s) con éxito!`);
        console.log('comandos globais podem levar alguns minutos para aparecer no Discord.');
    } catch (error) {
        console.error('Error ao registrar comandos:', error);
    }
})();
