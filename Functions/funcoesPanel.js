const {
    ActionRowBuilder,
    ButtonBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} = require('discord.js');
const {
    BRAND,
    BTN,
    createBaseContainer,
    addTitle,
    addDivider,
    addText,
    navButton,
    backRow,
    privatePanelPayload,
    publicPanelPayload,
    emojiOr
} = require('./uiHelper');

const CATEGORIES = {
    mensajes: {
        label: 'Mensajes',
        description: 'DMs, backup, flood y extracción',
        emoji: 'mensaje',
        fallback: '💬',
        tools: [
            { id: 'limpar_dms', label: 'Limpiar DMs', desc: 'Borra mensajes de las DMs', emoji: 'limpeza', fb: '🧹' },
            { id: 'fechar_dms', label: 'Cerrar DMs', desc: 'Cierra conversaciones abiertas', emoji: 'cerrar', fb: '✖️' },
            { id: 'backup_mensagens', label: 'Backup', desc: 'Transcripción de DMs', emoji: 'backup', fb: '📦' },
            { id: 'extrair_mensagens', label: 'Extraer', desc: 'Copia mensajes entre canales', emoji: 'extrair', fb: '📤' },
            { id: 'flodar_canais', label: 'Flood', desc: 'Mensajes en masa', emoji: 'mensaje', fb: '📨' },
            { id: 'divulgacao', label: 'Divulgación', desc: 'Envío masivo vía DM', emoji: 'dm', fb: '📢' }
        ]
    },
    cuenta: {
        label: 'Cuenta',
        description: 'Amigos, grupos y OAuth',
        emoji: 'user',
        fallback: '👤',
        tools: [
            { id: 'sair_de_grupos', label: 'Salir de Grupos', desc: 'Sale de grupos DM', emoji: 'grupos', fb: '👥' },
            { id: 'remover_amizades', label: 'Eliminar Amigos', desc: 'Elimina amistades', emoji: 'user', fb: '👋' },
            { id: 'remover_oauth2', label: 'Eliminar OAuth', desc: 'Revoca apps autorizadas', emoji: 'nuvemNegative', fb: '🔒' }
        ]
    },
    servidor: {
        label: 'Servidor',
        description: 'Clonar, limpiar y farm',
        emoji: 'clonar',
        fallback: '🏠',
        tools: [
            { id: 'limpar_servidores', label: 'Salir de Servers', desc: 'Sale de todos los servidores', emoji: 'lixeira', fb: '🚪' },
            { id: 'limpar_mensagens_servidores', label: 'Limpiar Chat', desc: 'Limpia msgs en servers', emoji: 'limpeza', fb: '🧹' },
            { id: 'farm_call', label: 'Farm Call', desc: 'Permanece en llamada automáticamente', emoji: 'conectar', fb: '🔊' },
            { id: 'clonar_servidor', label: 'Clonar Server', desc: 'Clona la estructura de un server', emoji: 'clonar', fb: '📋', isButton: true },
            { id: 'criar_servidor_ia', label: 'Server con IA', desc: 'Crea server vía IA', emoji: 'confugurar', fb: '🤖' },
            { id: 'auto_bump', label: 'Auto Bump', desc: 'Bump automático cada 2h', emoji: 'time', fb: '⏰' }
        ]
    },
    status: {
        label: 'Status',
        description: 'RPC y status rotativo',
        emoji: 'rich',
        fallback: '✨',
        tools: [
            { id: 'rich_presence', label: 'Rich Presence', desc: 'Estado personalizado (RPC)', emoji: 'rich', fb: '🎮' },
            { id: 'alternar_status', label: 'Rotar Status', desc: 'Alterna varios estados', emoji: 'resetar', fb: '🔄' }
        ]
    },
    extras: {
        label: 'Extras',
        description: 'Utilidades',
        emoji: 'funcoes',
        fallback: '⚡',
        tools: [
            { id: 'clonar_site', label: 'Clonar Sitio', desc: 'Clona sitio a partir de la URL', emoji: 'site', fb: '🌐' }
        ]
    }
};

/** Hub Tools — select menu con categorías */
function createFuncoesPanel(interaction) {
    const container = createBaseContainer();
    addTitle(container, BRAND);
    addText(
        container,
        [
            '### Herramientas',
            `-# Sesión de **${interaction.user.username}**`,
            '',
            'Elige un **área** en el menú de abajo.',
            '',
            '**Cómo funciona**',
            '1. Selecciona la categoría (Mensajes, Cuenta, Servidor…)',
            '2. Abre otro menú con las **funciones de esa área**',
            '3. Luego eliges la herramienta y la usas',
            '',
            '-# Cada categoría guarda varias funciones dentro.'
        ].join('\n')
    );
    addDivider(container);

    const select = new StringSelectMenuBuilder()
        .setCustomId('flow_tools_category_select')
        .setPlaceholder('Seleccionar área de herramientas...')
        .addOptions(
            Object.entries(CATEGORIES).map(([id, cat]) =>
                new StringSelectMenuOptionBuilder()
                    .setLabel(cat.label)
                    .setDescription(`${cat.description} · ${cat.tools.length} función(es) dentro`)
                    .setValue(id)
                    .setEmoji(emojiOr(cat.emoji, cat.fallback))
            )
        );

    container.addActionRowComponents(new ActionRowBuilder().addComponents(select));

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_session_close', 'Cerrar', { style: BTN.GRAY })
        )
    ]);
}

function createCategoriaPanel(interaction, categoryId) {
    const cat = CATEGORIES[categoryId];
    if (!cat) return createFuncoesPanel(interaction);

    const container = createBaseContainer();
    addTitle(container, cat.label);
    addText(
        container,
        [
            `-# ${cat.description}`,
            '',
            `**${cat.tools.length}** función(es) en esta área.`,
            'Elige en el menú lo que deseas ejecutar.',
            '',
            '-# Vuelve a **Herramientas** para cambiar de categoría.'
        ].join('\n')
    );
    addDivider(container);

    const selectTools = cat.tools.filter(t => !t.isButton);
    const buttonTools = cat.tools.filter(t => t.isButton);

    if (selectTools.length) {
        const select = new StringSelectMenuBuilder()
            .setCustomId('funcoes_select')
            .setPlaceholder(`${cat.label} · elegir función...`)
            .addOptions(
                selectTools.map(t =>
                    new StringSelectMenuOptionBuilder()
                        .setLabel(t.label)
                        .setDescription(t.desc)
                        .setValue(t.id)
                        .setEmoji(emojiOr(t.emoji, t.fb))
                )
            );
        container.addActionRowComponents(new ActionRowBuilder().addComponents(select));
    }

    if (buttonTools.length) {
        const row = new ActionRowBuilder();
        for (const t of buttonTools) {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(t.id)
                    .setLabel(t.label)
                    .setEmoji(emojiOr(t.emoji, t.fb))
                    .setStyle(BTN.BLUE)
            );
        }
        container.addActionRowComponents(row);
    }

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_tools_hub', 'Herramientas', {
                emoji: emojiOr('volver', '◀'),
                style: BTN.GRAY
            }),
            navButton('flow_session_close', 'Cerrar', { style: BTN.GREEN })
        )
    ]);
}

function createContaPanel(interaction) {
    const container = createBaseContainer();
    addTitle(container, BRAND);
    addText(
        container,
        [
            '### Cuenta',
            '-# Vincula el token de tu cuenta para liberar las herramientas.',
            '',
            'Tus datos no aparecen en el panel público.',
            'Nada aquí se comparte con otros miembros.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('flow_conta_token', 'Vincular Token', {
                emoji: emojiOr('token', '🔑'),
                style: BTN.GREEN
            }),
            navButton('flow_conta_remover', 'Eliminar Token', {
                emoji: emojiOr('lixeira', '🗑️'),
                style: BTN.GRAY
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_session_close', 'Cerrar', { style: BTN.BLUE })
        )
    ]);
}

function createKeyPanel(interaction) {
    const container = createBaseContainer();
    addTitle(container, BRAND);
    addText(
        container,
        [
            '### Key',
            '-# Canjea tu key para activar el plan.',
            '',
            'Usa solo keys oficiales de Flow.',
            'El canje es privado — solo tú ves el resultado.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('flow_key_resgatar', 'Canjear Key', {
                emoji: emojiOr('key', '🎟️'),
                style: BTN.GREEN
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_session_close', 'Cerrar', { style: BTN.GRAY })
        )
    ]);
}

function createPublicPanel() {
    const container = createBaseContainer();
    addTitle(container, BRAND);
    addText(
        container,
        [
            '-# Hub de herramientas del servidor',
            '',
            'Bienvenido a **Flow Tools**.',
            'Usa los botones de abajo para abrir tu sesión **privada** — nadie más verá lo que haces.',
            '',
            '### Cómo usar',
            '**1 · Cuenta** — vincula el token de tu cuenta',
            '**2 · Key** — canjea tu plan (si aún no tienes uno)',
            '**3 · Herramientas** — elige el área y ejecuta las funciones',
            '',
            '### Botones',
            '**Herramientas** · categorías y automatizaciones',
            '**Cuenta** · token y vínculo de cuenta',
            '**Key** · activación de plan',
            '',
            '-# Este panel es fijo en el canal. Tus acciones se abren solo para ti.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('flow_public_tools', 'Herramientas', {
                emoji: emojiOr('funcoes', '⚡'),
                style: BTN.GREEN
            }),
            navButton('flow_public_conta', 'Cuenta', {
                emoji: emojiOr('token', '🔑'),
                style: BTN.BLUE
            }),
            navButton('flow_public_key', 'Key', {
                emoji: emojiOr('key', '🎟️'),
                style: BTN.GRAY
            })
        )
    );

    return publicPanelPayload(container);
}

module.exports = {
    CATEGORIES,
    createFuncoesPanel,
    createCategoriaPanel,
    createContaPanel,
    createKeyPanel,
    createPublicPanel
};
