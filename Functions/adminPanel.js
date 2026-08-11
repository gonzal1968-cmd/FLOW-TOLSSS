const { ActionRowBuilder, ButtonBuilder } = require('discord.js');
const {
    BRAND,
    BTN,
    createBaseContainer,
    addTitle,
    addDivider,
    addText,
    navButton,
    privatePanelPayload,
    emojiOr
} = require('./uiHelper');

function createConfigPanel(interaction) {
    const container = createBaseContainer();
    addTitle(container, BRAND);
    addText(
        container,
        [
            '### Admin',
            `-# ${interaction.user.username}`,
            '',
            'Gerenciamento interno do sistema.',
            'Só o dueño acessa esta área.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('config_gerenciar_tools', 'Sistema', {
                emoji: emojiOr('gestionar', '🛠️'),
                style: BTN.GREEN
            }),
            navButton('config_definicoes', 'Logs', {
                emoji: emojiOr('definicoes', '⚙️'),
                style: BTN.BLUE
            }),
            navButton('admin_keys_hub', 'Keys', {
                emoji: emojiOr('keySystem', '🎟️'),
                style: BTN.GRAY
            })
        )
    );

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('config_blacklist', 'Banlist', {
                emoji: emojiOr('martelo', '🔨'),
                style: BTN.GRAY
            }),
            navButton('config_gerenciar_rpc', 'RPC', {
                emoji: emojiOr('rich', '✨'),
                style: BTN.BLUE
            })
        )
    );

    // Atalho para o hub completo /admin
    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_hub', 'Admin Completo', {
                style: BTN.GREEN,
                emoji: emojiOr('definicoes', '⚙️')
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_session_close', 'cerrar', { style: BTN.GRAY })
        )
    ]);
}


module.exports = { createConfigPanel };
