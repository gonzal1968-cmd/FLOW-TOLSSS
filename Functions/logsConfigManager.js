
const fs = require('fs');
const path = require('path');
const { 
    ContainerBuilder, 
    SectionBuilder, 
    TextDisplayBuilder, 
    ActionRowBuilder, 
    StringSelectMenuBuilder, 
    StringSelectMenuOptionBuilder,
    ButtonBuilder,
    MessageFlags,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ThumbnailBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize
} = require('discord.js');
const { Emojis } = require('../DataBaseJson');

const logsConfigPath = path.join(__dirname, '../DataBaseJson/logs.json');
let logsConfigCache = null;

function loadLogsConfig() {
    if (logsConfigCache !== null) {
        return logsConfigCache;
    }
    
    if (fs.existsSync(logsConfigPath)) {
        logsConfigCache = JSON.parse(fs.readFileSync(logsConfigPath, 'utf8'));
        return logsConfigCache;
    }
    return {
        logsNotificacoes: null,
        logsResgateKey: null,
        logsPlanosExpirados: null
    };
}

function saveLogsConfig(config) {
    logsConfigCache = config;
    fs.writeFileSync(logsConfigPath, JSON.stringify(config));
}

function setLogChannel(logType, channelId) {
    const config = loadLogsConfig();
    config[logType] = channelId;
    saveLogsConfig(config);
}

function getLogChannel(logType) {
    const config = loadLogsConfig();
    return config[logType];
}

function createLogsPanel(interaction) {
    const {
        BRAND,
        createBaseContainer,
        addTitle,
        addDivider,
        addText,
        backRow,
        panelReply
    } = require('./uiHelper');

    const config = loadLogsConfig();

    const notificacoesStatus = config.logsNotificacoes ? `<#${config.logsNotificacoes}>` : '`Não configurado`';
    const resgateKeyStatus = config.logsResgateKey ? `<#${config.logsResgateKey}>` : '`Não configurado`';
    const planosExpiradosStatus = config.logsPlanosExpirados ? `<#${config.logsPlanosExpirados}>` : '`Não configurado`';

    const container = createBaseContainer();
    addTitle(container, `${BRAND} · ajustes`);
    addText(
        container,
        [
            `**notificaciones** · ${notificacoesStatus}`,
            `**canje de key** · ${resgateKeyStatus}`,
            `**planes expirados** · ${planosExpiradosStatus}`
        ].join('\n')
    );
    addDivider(container);

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('select_log_config')
        .setPlaceholder('configurar canal de log...')
        .addOptions(
            new StringSelectMenuOptionBuilder()
                .setLabel('notificaciones')
                .setValue('logsNotificacoes')
                .setDescription('canal de notificaciones de ejecución'),
            new StringSelectMenuOptionBuilder()
                .setLabel('canje de key')
                .setValue('logsResgateKey')
                .setDescription('canal de canje de keys'),
            new StringSelectMenuOptionBuilder()
                .setLabel('planes expirados')
                .setValue('logsPlanosExpirados')
                .setDescription('canal de planes expirados')
        );

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(selectMenu)
    );

    return panelReply(container, [backRow('voltar_config_principal', 'Admin')]);
}

async function handleLogsConfigSelect(interaction) {
    const logType = interaction.values[0];
    
    let logLabel = '';
    if (logType === 'logsNotificacoes') logLabel = 'Log notificaciones';
    else if (logType === 'logsResgateKey') logLabel = 'Log canje de key';
    else if (logType === 'logsPlanosExpirados') logLabel = 'Log planes expirados';

    const modal = new ModalBuilder()
        .setCustomId(`modal_log_config_${logType}`)
        .setTitle(`configurar ${logLabel}`);

    const channelInput = new TextInputBuilder()
        .setCustomId('channel_id')
        .setLabel('ID del canal')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('escribe el ID del canal')
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(channelInput)
    );
    
    try {
        await interaction.showModal(modal);
        return true;
    } catch (error) {
        await interaction.reply({
            content: `error al abrir el modal: ${error.message}`,
            ephemeral: true
        });
        return false;
    }
}

async function handleLogsConfigModal(interaction) {
    const logType = interaction.customId.replace('modal_log_config_', '');
    const channelId = interaction.fields.getTextInputValue('channel_id').trim();

    try {
        const channel = await interaction.client.channels.fetch(channelId);
        if (!channel || !channel.isTextBased()) {
            await interaction.reply({
                content: 'canal inválido. verifica el ID e inténtalo de nuevo.',
                ephemeral: true
            });
            return true;
        }

        setLogChannel(logType, channelId);

        // actualizar el mensaje original com a nova configuración
        const { container, voltarButton } = createLogsPanel(interaction);
        
        await interaction.update({
            content: '',
            components: [container.toJSON(), voltarButton],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

    } catch (error) {
        await interaction.reply({
            content: 'error al configurar el canal. verifica el ID e inténtalo de nuevo.',
            ephemeral: true
        });
    }

    return true;
}

module.exports = {
    createLogsPanel,
    handleLogsConfigSelect,
    handleLogsConfigModal,
    getLogChannel,
    setLogChannel,
    loadLogsConfig
};
