const { SlashCommandBuilder, ApplicationCommandType, PermissionFlagsBits } = require('discord.js');
const { BRAND } = require('../Functions/uiHelper');
const { createPublicPanel } = require('../Functions/funcoesPanel');
const { denyIfBlocked } = require('../Functions/accessGuard');

async function enviarLog(interaction) {
    try {
        const cfg = require('../DataBaseJson/logs.json');
        const channelId = cfg.logsNotificacoes;
        if (!channelId) return;
        const canal = interaction.client.channels.cache.get(channelId);
        if (!canal) return;
        await canal.send({
            embeds: [{
                title: `${BRAND} · Panel público`,
                description: `Publicado por \`${interaction.user.tag}\` (\`${interaction.user.id}\`) en <#${interaction.channelId}>`,
                color: 0x0b0b0b,
                timestamp: new Date()
            }]
        });
    } catch {}
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('panel')
        .setDescription(`Publica el panel público de ${BRAND} en este canal`)
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    type: ApplicationCommandType.ChatInput,

    async execute(interaction) {
        if (await denyIfBlocked(interaction)) return;

        await interaction.deferReply({ ephemeral: true });

        const payload = createPublicPanel();
        await interaction.channel.send(payload);

        await enviarLog(interaction);

        await interaction.editReply({
            content: `Panel público de **${BRAND}** publicado en este canal.\n-# Todos pueden usar los botones. Cada uno recibe una sesión privada.`
        });
    }
};
