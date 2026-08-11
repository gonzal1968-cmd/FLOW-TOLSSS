const {
    ActionRowBuilder,
    ButtonBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    AttachmentBuilder,
    LabelBuilder,
    RoleSelectMenuBuilder
} = require('discord.js');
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
const keys = require('./keysManager');

function statsLines() {
    const s = keys.getStats();
    return [
        `**Keys disponibles** · \`${s.keysAvailable}\``,
        `**Keys usadas** · \`${s.keysRedeemed}\``,
        `**Keys revocadas** · \`${s.keysRevoked}\``,
        `**Usuarios activos** · \`${s.usersActive}\``,
        `**planes expirados (hist.)** · \`${s.usersExpired}\``
    ].join('\n');
}

/** Hub principal /admin */
function createAdminHub(interaction) {
    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Admin`);
    addText(
        container,
        [
            `-# ${interaction.user.username}`,
            '',
            'centro de administración do sistema.',
            '',
            '### vista general',
            statsLines(),
            '',
            '-# keys, usuarios y mantenimiento en un solo lugar.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_keys_hub', 'Keys', {
                emoji: emojiOr('keySystem', '🎟️'),
                style: BTN.GREEN
            }),
            navButton('admin_users_hub', 'Usuarios', {
                emoji: emojiOr('user', '👥'),
                style: BTN.BLUE
            }),
            navButton('admin_stats', 'Stats', {
                emoji: emojiOr('extrair', '📊'),
                style: BTN.GRAY
            })
        )
    );

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_lookup_key', 'buscar key', {
                emoji: emojiOr('token', '🔎'),
                style: BTN.GRAY
            }),
            navButton('admin_lookup_user', 'buscar usuario', {
                emoji: emojiOr('ID', '👤'),
                style: BTN.GRAY
            }),
            navButton('admin_sistema', 'Sistema', {
                emoji: emojiOr('gestionar', '🛠️'),
                style: BTN.BLUE
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('flow_session_close', 'cerrar', { style: BTN.GRAY })
        )
    ]);
}

function createAdminKeysPanel(interaction) {
    const available = keys.getKeysAtivas();
    const total = keys.loadKeys().keys.length;
    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Keys`);
    addText(
        container,
        [
            '### sistema de keys v2',
            '',
            `**disponibles** · \`${available}\``,
            `**en la base de datos** · \`${total}\``,
            `**Usuarios activos** · \`${keys.getPlanosAtivos()}\``,
            '',
            '**Formato** `FLOW-XXXX-XXXX-XXXX`',
            'Cada key tem tipo, duración, rol, usos e lote.',
            '',
            '-# generar por lotes, revocar, exportar y limpiar.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_keys_generate', 'generar', {
                emoji: emojiOr('key', '✨'),
                style: BTN.GREEN
            }),
            navButton('admin_keys_list', 'Listar', {
                emoji: emojiOr('extrair', '📋'),
                style: BTN.BLUE
            }),
            navButton('admin_keys_export', 'Exportar', {
                emoji: emojiOr('backup', '📤'),
                style: BTN.GRAY
            })
        )
    );

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_keys_revoke', 'revocar', {
                emoji: emojiOr('cerrar', '⛔'),
                style: BTN.GRAY
            }),
            navButton('admin_keys_purge', 'limpiar disponibles', {
                emoji: emojiOr('lixeira', '🗑️'),
                style: BTN.BLUE
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('admin_hub', 'Admin', { style: BTN.GRAY, emoji: emojiOr('volver', '◀') })
        )
    ]);
}

function createAdminUsersPanel(interaction) {
    const users = keys.listActiveUsers();
    const preview = users.slice(0, 8).map((u, i) =>
        `\`${i + 1}.\` <@${u.userId}> · expira <t:${Math.floor(u.expiresAt / 1000)}:R> · \`${u.remainingLabel}\``
    ).join('\n') || '_Nenhum usuario activo._';

    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Usuarios`);
    addText(
        container,
        [
            `### planes activos · \`${users.length}\``,
            '',
            preview,
            users.length > 8 ? `\n-# +${users.length - 8} ocultos — use Exportar ou Buscar.` : '',
            '',
            '-# extiende, elimina o exporta a lista completa.'
        ].join('\n')
    );
    addDivider(container);

    container.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            navButton('admin_users_export', 'exportar lista', {
                style: BTN.GREEN,
                emoji: emojiOr('backup', '📤')
            }),
            navButton('admin_users_extend', 'extender', {
                style: BTN.BLUE,
                emoji: emojiOr('time', '⏱️')
            }),
            navButton('admin_users_remove', 'eliminar plan', {
                style: BTN.GRAY,
                emoji: emojiOr('lixeira', '🗑️')
            })
        )
    );

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('admin_hub', 'Admin', { style: BTN.GRAY, emoji: emojiOr('volver', '◀') })
        )
    ]);
}

function createAdminStatsPanel(interaction) {
    const s = keys.getStats();
    const events = s.recentEvents.slice(0, 8).map(e => {
        const t = `<t:${Math.floor(e.at / 1000)}:R>`;
        return `• \`${e.type}\` ${t}`;
    }).join('\n') || '_Sem eventos._';

    const container = createBaseContainer();
    addTitle(container, `${BRAND} · Stats`);
    addText(
        container,
        [
            '### Números',
            statsLines(),
            '',
            '### eventos recientes',
            events
        ].join('\n')
    );
    addDivider(container);

    return privatePanelPayload(container, [
        new ActionRowBuilder().addComponents(
            navButton('admin_hub', 'Admin', { style: BTN.GRAY, emoji: emojiOr('volver', '◀') })
        )
    ]);
}

// ─── Modais ──────────────────────────────────────────────────────────────────

async function showGenerateKeysModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_generate_keys')
        .setTitle('Flow · generar Keys');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('cantidad')
                .setLabel('Cantidad (1-100)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Ex: 5')
                .setRequired(true)
                .setMaxLength(3)
        ),
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('duracao')
                .setLabel('Duración do plan')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('7d | 30d | 12h | 1w | vitalicio')
                .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('role_id')
                .setLabel('ID do rol')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('ID numérico do rol a dar no canje')
                .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('max_uses')
                .setLabel('Usos por key (padrão 1)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('1')
                .setRequired(false)
                .setMaxLength(2)
        ),
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('note')
                .setLabel('Nota / lote (opcional)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Ex: promo março, revendedor X')
                .setRequired(false)
                .setMaxLength(80)
        )
    );

    await interaction.showModal(modal);
    return true;
}

async function showRevokeKeyModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_revoke_key')
        .setTitle('Flow · revocar Key');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('key_code')
                .setLabel('código de la key')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('FLOW-XXXX-XXXX-XXXX')
                .setRequired(true)
        )
    );
    await interaction.showModal(modal);
    return true;
}

async function showLookupKeyModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_lookup_key')
        .setTitle('Flow · buscar key');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('key_code')
                .setLabel('código de la key')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('FLOW-XXXX-XXXX-XXXX')
                .setRequired(true)
        )
    );
    await interaction.showModal(modal);
    return true;
}

async function showLookupUserModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_lookup_user')
        .setTitle('Flow · Buscar Usuario');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('user_id')
                .setLabel('ID del usuario')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('ID numérico de Discord')
                .setRequired(true)
        )
    );
    await interaction.showModal(modal);
    return true;
}

async function showExtendUserModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_extend_user')
        .setTitle('Flow · extender Plan');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('user_id')
                .setLabel('ID del usuario')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('duracao')
                .setLabel('tiempo a añadir')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('7d | 30d | 12h')
                .setRequired(true)
        )
    );
    await interaction.showModal(modal);
    return true;
}

async function showRemoveUserModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('admin_modal_remove_user')
        .setTitle('Flow · eliminar plan');

    modal.addComponents(
        new ActionRowBuilder().addComponents(
            new TextInputBuilder()
                .setCustomId('user_id')
                .setLabel('ID del usuario')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
        )
    );
    await interaction.showModal(modal);
    return true;
}

// ─── Handlers de ação ────────────────────────────────────────────────────────

async function handleGenerateKeysModal(interaction) {
    const cantidad = parseInt(interaction.fields.getTextInputValue('cantidad'), 10);
    const duracao = interaction.fields.getTextInputValue('duracao').trim();
    const roleId = interaction.fields.getTextInputValue('role_id').trim();
    const maxUsesRaw = interaction.fields.getTextInputValue('max_uses')?.trim();
    const note = interaction.fields.getTextInputValue('note')?.trim() || '';

    if (!/^\d{17,20}$/.test(roleId)) {
        await interaction.reply({ content: 'ID de rol inválido.', ephemeral: true });
        return true;
    }
    if (!cantidad || cantidad < 1 || cantidad > 100) {
        await interaction.reply({ content: 'Cantidad deve ser entre 1 e 100.', ephemeral: true });
        return true;
    }
    if (keys.parseDuracao(duracao) <= 0) {
        await interaction.reply({ content: 'Duración inválida. Use ex: `7d`, `30d`, `12h`, `vitalicio`.', ephemeral: true });
        return true;
    }

    try {
        const result = keys.createKeys({
            cantidad,
            roleId,
            duracao,
            maxUses: maxUsesRaw ? parseInt(maxUsesRaw, 10) : 1,
            note,
            createdBy: interaction.user.id
        });

        const text = [
            `# Flow Tools · keys generadas`,
            `Lote: ${result.batchId}`,
            `Qtd: ${result.codes.length}`,
            `Duración: ${result.keys[0].durationLabel}`,
            `Tipo: ${result.keys[0].type}`,
            `rol: ${roleId}`,
            `usos/key: ${result.keys[0].maxUses}`,
            note ? `Nota: ${note}` : null,
            '',
            ...result.codes
        ].filter(Boolean).join('\n');

        const file = new AttachmentBuilder(Buffer.from(text, 'utf8'), {
            name: `flow-keys-${result.batchId}.txt`
        });

        await interaction.reply({
            content: `**${result.codes.length}** keys generadas · lote \`${result.batchId}\`\n-# Duración **${result.keys[0].durationLabel}** · tipo \`${result.keys[0].type}\``,
            files: [file],
            ephemeral: true
        });
    } catch (e) {
        await interaction.reply({ content: `Error: ${e.message}`, ephemeral: true });
    }
    return true;
}

async function handleRevokeKeyModal(interaction) {
    const code = interaction.fields.getTextInputValue('key_code').trim();
    const result = keys.revokeKey(code, interaction.user.id);
    await interaction.reply({ content: result.message, ephemeral: true });
    return true;
}

async function handleLookupKeyModal(interaction) {
    const code = interaction.fields.getTextInputValue('key_code').trim();
    const k = keys.getKeyByCode(code);
    if (!k) {
        await interaction.reply({ content: 'Key no encontrada.', ephemeral: true });
        return true;
    }

    const redeems = (k.redeemedBy || [])
        .map(r => `• <@${r.userId}> · <t:${Math.floor(r.at / 1000)}:f>`)
        .join('\n') || '_Nenhum canje._';

    await interaction.reply({
        content: [
            `**Key** \`${k.code}\``,
            `**Status** · \`${k.status}\``,
            `**Tipo** · \`${k.type}\` · **Duración** · \`${k.durationLabel}\``,
            `**Usos** · \`${k.uses}/${k.maxUses}\``,
            `**rol** · <@&${k.roleId}>`,
            `**Lote** · \`${k.batchId || '—'}\``,
            `**Criada** · <t:${Math.floor(k.createdAt / 1000)}:f>`,
            k.note ? `**Nota** · ${k.note}` : null,
            '',
            '**Resgates**',
            redeems
        ].filter(Boolean).join('\n'),
        ephemeral: true
    });
    return true;
}

async function handleLookupUserModal(interaction) {
    const userId = interaction.fields.getTextInputValue('user_id').trim();
    const plan = keys.getUserPlan(userId);
    const all = keys.listAllUsers().find(u => u.userId === userId);

    if (!plan && !all) {
        await interaction.reply({ content: 'Usuario sem plan no sistema.', ephemeral: true });
        return true;
    }

    const p = plan || all;
    const hist = (p.history || []).slice(-5).map(h =>
        `• \`${h.action}\` ${h.label || ''} <t:${Math.floor(h.at / 1000)}:R>`
    ).join('\n') || '_Sem histórico._';

    await interaction.reply({
        content: [
            `**Usuario** · <@${p.userId}> (\`${p.userId}\`)`,
            `**Status** · ${p.active ? '`Activo`' : '`expirado`'}`,
            `**Tipo** · \`${p.planType}\``,
            `**rol** · ${p.roleId ? `<@&${p.roleId}>` : '`—`'}`,
            `**Início** · <t:${Math.floor(p.startedAt / 1000)}:f>`,
            `**Expira** · <t:${Math.floor(p.expiresAt / 1000)}:f> (<t:${Math.floor(p.expiresAt / 1000)}:R>)`,
            `**Restante** · \`${p.remainingLabel}\``,
            `**Keys usadas** · \`${(p.keysRedeemed || []).length}\``,
            '',
            '**Histórico recente**',
            hist
        ].join('\n'),
        ephemeral: true
    });
    return true;
}

async function handleExtendUserModal(interaction) {
    const userId = interaction.fields.getTextInputValue('user_id').trim();
    const duracao = interaction.fields.getTextInputValue('duracao').trim();
    const result = keys.extendUserPlan(userId, duracao, interaction.user.id);
    await interaction.reply({ content: result.message, ephemeral: true });
    return true;
}

async function handleRemoveUserModal(interaction) {
    const userId = interaction.fields.getTextInputValue('user_id').trim();
    const result = keys.removeUserPlan(userId, interaction.user.id, interaction.client);
    await interaction.reply({ content: result.message, ephemeral: true });
    return true;
}

async function exportAvailableKeys(interaction) {
    const list = keys.listKeys({ available: true });
    if (!list.length) {
        await interaction.reply({ content: 'Ninguna key disponível.', ephemeral: true });
        return true;
    }
    const text = list.map(k =>
        `${k.code} | ${k.durationLabel} | uses ${k.uses}/${k.maxUses} | ${k.type} | ${k.batchId || '-'} | ${k.note || ''}`
    ).join('\n');
    const file = new AttachmentBuilder(Buffer.from(text, 'utf8'), { name: 'flow-keys-disponiveis.txt' });
    await interaction.reply({
        content: `**${list.length}** keys disponibles exportadas.`,
        files: [file],
        ephemeral: true
    });
    return true;
}

async function exportUsers(interaction) {
    const users = keys.listActiveUsers();
    if (!users.length) {
        await interaction.reply({ content: 'Ninguno usuario activo.', ephemeral: true });
        return true;
    }
    const text = users.map(u =>
        `${u.userId} | expira ${new Date(u.expiresAt).toISOString()} | ${u.remainingLabel} | ${u.planType} | role ${u.roleId || '-'}`
    ).join('\n');
    const file = new AttachmentBuilder(Buffer.from(text, 'utf8'), { name: 'flow-users-activos.txt' });
    await interaction.reply({
        content: `**${users.length}** usuarios activos exportados.`,
        files: [file],
        ephemeral: true
    });
    return true;
}

async function listKeysPreview(interaction) {
    const list = keys.listKeys({ available: true }).slice(0, 15);
    if (!list.length) {
        await interaction.reply({ content: 'Ninguna key disponível.', ephemeral: true });
        return true;
    }
    const lines = list.map((k, i) =>
        `\`${i + 1}.\` \`${k.code}\` · **${k.durationLabel}** · \`${k.uses}/${k.maxUses}\` · \`${k.type}\``
    ).join('\n');
    await interaction.reply({
        content: `### Keys disponibles (top ${list.length})\n${lines}\n-# Use **Exportar** para o arquivo completo.`,
        ephemeral: true
    });
    return true;
}

module.exports = {
    createAdminHub,
    createAdminKeysPanel,
    createAdminUsersPanel,
    createAdminStatsPanel,
    showGenerateKeysModal,
    showRevokeKeyModal,
    showLookupKeyModal,
    showLookupUserModal,
    showExtendUserModal,
    showRemoveUserModal,
    handleGenerateKeysModal,
    handleRevokeKeyModal,
    handleLookupKeyModal,
    handleLookupUserModal,
    handleExtendUserModal,
    handleRemoveUserModal,
    exportAvailableKeys,
    exportUsers,
    listKeysPreview
};
