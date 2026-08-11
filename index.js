const { Client, GatewayIntentBits, Collection, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config.json');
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

if (!config.token || config.token.includes('COLE_') || config.token.includes('AQUI') || config.token === 'token do bot') {
    console.error('Configura el token en config.json');
    process.exit(1);
}

if (!config.ownerId.length || String(config.ownerId[0]).includes('SEU_ID') || config.ownerId[0] === 'id do dueño') {
    console.error('Configura el ownerId en config.json (tu ID de Discord)');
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
        console.log('Comandos globales limpiados (evita duplicados).');

        // Registra solo por servidor (aparece al instante, sin duplicar)
        const guilds = [...client.guilds.cache.values()];
        for (const guild of guilds) {
            await client.application.commands.set(commandsData, guild.id);
            console.log(`Comandos registrados en el servidor: ${guild.name} (${guild.id})`);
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
        console.log(`Comandos registrados en el nuevo servidor: ${guild.name}`);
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
            await handlePainelButtons(interaction);
        } catch (error) {
            console.error(error);
        }
    }

    if (interaction.isModalSubmit()) {
        try {
            await handlePainelModals(interaction);
        } catch (error) {
            console.error(error);
        }
    }

    if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'flow_tools_category_select') {
            try {
                const categoryId = interaction.values[0];
                const { createCategoriaPanel } = require('./Functions/funcoesPanel');
                await interaction.update(createCategoriaPanel(interaction, categoryId));
            } catch (error) {
                console.error(error);
            }
            return;
        }
        if (interaction.customId === 'funcoes_select') {
            await handlePainelSelect(interaction);
            return;
        }
        if (interaction.customId === 'select_log_config') {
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
    }
});

client.login(config.token);
