const { Client, GatewayIntentBits, Collection, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./Functions/configLoader');
const { handlePainelButtons } = require('./handlers/buttonHandler');
const { handlePainelModals } = require('./handlers/modalHandler');
const { handlePainelSelect } = require('./handlers/selectHandler');
const { cleanExpiredConfigs } = require('./Functions/tempDatabase');
const { restoreActiveConfigs } = require('./Functions/configRestorer');
const { validateAndCleanDatabases } = require('./Functions/databaseManager');
const { UploadEmojis } = require('./FunctionEmojis/EmojisFunction');

// Normaliza ownerId: acepta string o array
if (typeof config.ownerId === 'string') {
    config.ownerId = [config.ownerId];
}
if (!Array.isArray(config.ownerId)) {
    config.ownerId = [];
}

if (!config.token) {
    console.error('Error: DISCORD_TOKEN no configurado en Railway o config.json');
    process.exit(1);
}

if (!config.ownerId.length) {
    console.error('Error: OWNER_ID no configurado en Railway o config.json');
    process.exit(1);
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    }
}

async function registerSlashCommands() {
    const commandsData = [];
    for (const command of client.commands.values()) {
        commandsData.push(command.data.toJSON());
    }

    try {
        // Elimina comandos globales para evitar duplicados con los de guild
        await client.application.commands.set([]);
        console.log('comandos globales limpiados (evita duplicados).');

        // Registra solo por servidor (aparece al instante, sin duplicar)
        const guilds = [...client.guilds.cache.values()];
        for (const guild of guilds) {
            await client.application.commands.set(commandsData, guild.id);
            console.log(`comandos registrados en el servidor: ${guild.name} (${guild.id})`);
        }

        console.log(`${commandsData.length} comando(s) registrado(s) sin duplicados.`);
    } catch (error) {
        console.error('Error al registrar comandos:', error.message);
    }
}

client.once('ready', async () => {
    console.log(`Bot online como ${client.user.tag}`);
    console.log(`ID del Cliente: ${client.user.id}`);

    await registerSlashCommands();
    
    const statuses = [
        { name: "Flow Tools", type: ActivityType.Custom },
        { name: "Flow · oscuro", type: ActivityType.Custom },
        { name: "Panel del canal", type: ActivityType.Custom }
    ];

    let i = 0;
    setInterval(() => {
        client.user.setPresence({
            activities: [statuses[i]],
            status: 'online'
        });
        i = (i + 1) % statuses.length;
    }, 10000);

    const { restaurarPlanosAposReinicio } = require('./Functions/keysManager');
    await restaurarPlanosAposReinicio(client);

    await validateAndCleanDatabases();
    await restoreActiveConfigs();
    await UploadEmojis(client);

    const { restoreAutoBumps } = require('./Functions/autoBumpManager');
    await restoreAutoBumps();

    const { verificarPlanosExpirados } = require('./Functions/keysManager');
    setInterval(async () => {
        await verificarPlanosExpirados(client);
    }, 60000);

    setInterval(() => {
        cleanExpiredConfigs(86400000);
        validateAndCleanDatabases();
    }, 3600000);
});

// Cuando el bot entra en un servidor nuevo, registra los comandos allí
client.on('guildCreate', async (guild) => {
    try {
        const commandsData = [...client.commands.values()].map(c => c.data.toJSON());
        await client.application.commands.set(commandsData, guild.id);
        console.log(`comandos registrados en el nuevo servidor: ${guild.name}`);
    } catch (error) {
        console.error(`Error al registrar comandos en ${guild.name}:`, error.message);
    }
});

client.on('interactionCreate', async interaction => {
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            const reply = { content: 'Error al ejecutar el comando.', ephemeral: true };
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(reply);
            } else {
                await interaction.reply(reply);
            }
        }
    }

    if (interaction.isButton()) {
        try {
            // Defer update de inmediato para evitar timeout de 3 segundos
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferUpdate().catch(() => {});
            }
            await handlePainelButtons(interaction);
        } catch (error) {
            console.error('Error en botón:', error);
        }
    }

    if (interaction.isModalSubmit()) {
        try {
            // No hacemos deferUpdate aquí porque muchos modales muestran otros modales o necesitan responder con deferReply
            await handlePainelModals(interaction);
        } catch (error) {
            console.error('Error en modal:', error);
        }
    }

    if (interaction.isStringSelectMenu()) {
        try {
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferUpdate().catch(() => {});
            }
            
            if (interaction.customId === 'flow_tools_category_select') {
                const categoryId = interaction.values[0];
                const { createCategoriaPanel } = require('./Functions/funcoesPanel');
                await interaction.editReply(createCategoriaPanel(interaction, categoryId));
                return;
            }
            if (interaction.customId === 'funcoes_select' || interaction.customId === 'select_log_config') {
                await handlePainelSelect(interaction);
                return;
            }
            if (interaction.customId === 'gerenciar_ferramenta_manutencao') {
                const { handleGerenciarFerramentaManutencaoSelect } = require('./handlers/selectHandler');
                await handleGerenciarFerramentaManutencaoSelect(interaction);
                return;
            }
            if (interaction.customId === 'rpc_editar_botao_select') {
                const { handleRpcEditarBotaoSelect } = require('./handlers/selectHandler');
                await handleRpcEditarBotaoSelect(interaction);
                return;
            }
        } catch (error) {
            console.error('Error en menú de selección:', error);
        }
    }
});

client.login(config.token);
