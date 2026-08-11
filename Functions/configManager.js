const {
    ActionRowBuilder,
    ButtonBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} = require('discord.js');
const { loadMaintenanceConfig, getTotalFerramentas, getFerramentasEmManutencao, getAllFerramentas } = require('./maintenanceManager');
const {
    BRAND,
    createBaseContainer,
    addTitle,
    addDivider,
    addText,
    navButton,
    backRow,
    panelReply,
    emojiOr
} = require('./uiHelper');

function createGerenciarToolsPanel(interaction) {
    const config = loadMaintenanceConfig();
    const isActive = config.manutencaoGeral || false;
    const availableTools = getTotalFerramentas();
    const toolsInMaintenance = getFerramentasEmManutencao();

    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Sistema`);
    addText(
        container,
        [
            `-# Olá **${interaction.user.username}**`,
            '',
            `**Mantenimiento** · ${isActive ? '`Activa`' : '`Desligada`'}`,
            `**Tools** · \`${availableTools}\``,
            `**Em mantenimiento** · \`${toolsInMaintenance}/${availableTools}\``
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('toggle_manutencao')
                .setLabel(isActive ? 'Desligar Mantenimiento' : 'Ligar Mantenimiento')
                .setStyle(isActive ? 2 : 3) // gray / green
        )
    );

    const herramientas = getAllFerramentas();
    const ferramentasEmManutencao = config.ferramentasEmManutencao || [];

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('gerenciar_ferramenta_manutencao')
        .setPlaceholder('Tool para mantenimiento...')
        .addOptions(
            herramientas.map(f =>
                new StringSelectMenuOptionBuilder()
                    .setLabel(f.label)
                    .setDescription(ferramentasEmManutencao.includes(f.id) ? 'Em mantenimiento' : f.description)
                    .setValue(f.id)
            )
        );

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(selectMenu)
    );

    return panelReply(container, [backRow('voltar_config_principal', 'Admin')]);
}

module.exports = {
    createGerenciarToolsPanel
};
