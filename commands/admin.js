const { SlashCommandBuilder, ApplicationCommandType } = require('discord.js');
const { isOwner } = require('../Functions/accessGuard');
const { createAdminHub } = require('../Functions/adminSystem');
const { BRAND } = require('../Functions/uiHelper');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription(`Panel de administración de ${BRAND} — keys, usuarios y estadísticas`),
    type: ApplicationCommandType.ChatInput,

    async execute(interaction) {
        if (!isOwner(interaction.user.id)) {
            await interaction.reply({
                content: 'Solo el dueño puede usar `/admin`.',
                ephemeral: true
            });
            return;
        }

        await interaction.reply(createAdminHub(interaction));
    }
};
