const { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder, ButtonBuilder, ActionRowBuilder, SeparatorBuilder, SeparatorSpacingSize, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags, AttachmentBuilder } = require('discord.js');
const { getBlacklistCount, addUserToBlacklist, removeUserFromBlacklist, getBlacklistedUsers } = require('./blacklistManager');
const { Emojis } = require('../DataBaseJson');

function createBlacklistPanel(interaction) {
    const {
        BRAND,
        createBaseContainer,
        addTitle,
        addDivider,
        addText,
        backRow,
        panelReply
    } = require('./uiHelper');

    const blacklistCount = getBlacklistCount();

    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Banlist`);
    addText(
        container,
        [
            `-# Olá **${interaction.user.username}**`,
            '',
            `**Banidos** · \`${blacklistCount}\``
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('blacklist_adicionar')
                .setLabel('Adicionar')
                .setStyle(3), // green
            new ButtonBuilder()
                .setCustomId('blacklist_remover')
                .setLabel('eliminar')
                .setStyle(1), // blue
            new ButtonBuilder()
                .setCustomId('blacklist_ver')
                .setLabel('Listar')
                .setStyle(2) // gray
        )
    );

    return panelReply(container, [backRow('voltar_config_principal', 'Admin')]);
}

async function handleBlacklistAdicionarButton(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_blacklist_adicionar')
        .setTitle('Adicionar à Blacklist');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('user_id')
                .setLabel('ID del usuario')
                .setPlaceholder('Insira o ID del usuario')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
        )
    );

    await interaction.showModal(modal);
    return true;
}

async function handleBlacklistRemoverButton(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_blacklist_remover')
        .setTitle('eliminar da Blacklist');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('user_id')
                .setLabel('ID del usuario')
                .setPlaceholder('Insira o ID del usuario')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
        )
    );

    await interaction.showModal(modal);
    return true;
}

async function handleBlacklistVerButton(interaction) {
    const users = getBlacklistedUsers();

    if (users.length === 0) {
        await interaction.reply({
            content: 'Ninguno usuario na blacklist.',
            ephemeral: true
        });
        return true;
    }

    const usersText = users.join('\n');
    const buffer = Buffer.from(usersText, 'utf-8');
    const attachment = new AttachmentBuilder(buffer, { name: 'blacklist.txt' });

    await interaction.reply({
        content: `**${users.length} usuarios na blacklist**`,
        files: [attachment],
        ephemeral: true
    });

    return true;
}

async function handleBlacklistAdicionarModal(interaction) {
    const userId = interaction.fields.getTextInputValue('user_id').trim();

    const added = addUserToBlacklist(userId);

    await interaction.deferUpdate();

    await interaction.editReply(createBlacklistPanel(interaction));

    if (added) {
        await interaction.followUp({
            content: `Usuario \`${userId}\` adicionado à banlist.`,
            ephemeral: true
        });
    } else {
        await interaction.followUp({
            content: `Usuario \`${userId}\` já está na banlist.`,
            ephemeral: true
        });
    }

    return true;
}

async function handleBlacklistRemoverModal(interaction) {
    const userId = interaction.fields.getTextInputValue('user_id').trim();

    const removed = removeUserFromBlacklist(userId);

    await interaction.deferUpdate();

    await interaction.editReply(createBlacklistPanel(interaction));

    if (removed) {
        await interaction.followUp({
            content: `Usuario \`${userId}\` removido da banlist.`,
            ephemeral: true
        });
    } else {
        await interaction.followUp({
            content: `Usuario \`${userId}\` não está na banlist.`,
            ephemeral: true
        });
    }

    return true;
}

module.exports = {
    createBlacklistPanel,
    handleBlacklistAdicionarButton,
    handleBlacklistRemoverButton,
    handleBlacklistVerButton,
    handleBlacklistAdicionarModal,
    handleBlacklistRemoverModal
};
