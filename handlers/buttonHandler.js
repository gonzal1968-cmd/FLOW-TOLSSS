const { handlePainelTokenButton } = require('../Functions/tokenManager');
const { createGerenciarToolsPanel } = require('../Functions/configManager');
const { toggleMaintenance } = require('../Functions/maintenanceManager');
const { MessageFlags } = require('discord.js');
const { handleClonarServidorButton, stopServerCloner, handleConfirmarClonagemButton, handleCancelarClonagemButton } = require('../Functions/serverCloner');
const { pararAlternancia, handleClearStatusConfig, handleStatusRotatorConfigurar, handleStatusRotatorIniciar, handleStatusRotatorParar, handleStatusRotatorPreview, handleStatusRotatorLimpar } = require('../Functions/statusRotator');
const { stopChannelFlooder } = require('../Functions/channelFlooder');
const { disconnectFromCall, handleVoiceFarmerConfigurar, handleVoiceFarmerIniciar, handleVoiceFarmerParar } = require('../Functions/voiceFarmer');
const { pararDivulgacao, handleDivulgacaoConfigurarButton, handleDivulgacaoIniciarButton, handleDivulgacaoVoltarButton, handleDivulgacaoResetButton, handleDivulgacaoEditarMensagemButton, handleDivulgacaoDefinirContentButton, handleDivulgacaoDefinirEmbedButton, handleDivulgacaoLimparContentButton, handleDivulgacaoLimparEmbedButton, handleDivulgacaoBotoesButton, handleDivulgacaoLimparBotoesButton, handleDivulgacaoVoltarPainelButton, handleDivulgacaoPreviewButton, handleDivulgacaoLimparConfigButton, handleDivulgacaoVoltarFuncoesButton } = require('../Functions/divulgationSystem');
const { stopDMCleaner } = require('../Functions/dmCleaner');
const { stopDMCloser } = require('../Functions/dmCloser');
const { stopFriendRemover } = require('../Functions/friendRemover');
const { stopServerLeaver } = require('../Functions/serverLeaver');
const { stopGroupLeaver } = require('../Functions/groupLeaver');
const { stopMessageExtractor } = require('../Functions/messageExtractor');
const { removeExecution } = require('../Functions/executionManager');
const { stopOAuthRemover } = require('../Functions/oauthRemover');

async function handlePainelButtons(interaction) {
    if (interaction.customId.startsWith('stop_farm_call_')) {
        const userId = interaction.customId.replace('stop_farm_call_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({
                content: 'Tú não puede detener la ejecución de otro usuario.',
                ephemeral: true
            });
            return true;
        }

        await interaction.deferUpdate();
        const stopped = await disconnectFromCall(userId);

        if (stopped) {
            await interaction.editReply({
                content: '**Desconectado do canal de voz con éxito!**',
                components: []
            });
        } else {
            await interaction.editReply({
                content: 'Ninguna conexão activa encontrada.',
                components: []
            });
        }
        return true;
    }

    if (interaction.customId.startsWith('stop_execution_')) {
        const functionName = interaction.customId.replace('stop_execution_', '');
        const userId = interaction.user.id;
        let stopped = false;

        await interaction.deferUpdate();

        if (functionName === 'alternar_status') {
            stopped = await pararAlternancia(userId);
        } else if (functionName === 'flodar_canais') {
            stopped = await stopChannelFlooder(userId, interaction.message.content);
        } else if (functionName === 'farm_call') {
            stopped = await disconnectFromCall(userId);
        }

        if (stopped) {
            removeExecution(userId, functionName);
            await interaction.editReply({
                content: 'Ejecución parada con éxito!',
                components: []
            });
        } else {
            await interaction.editReply({
                content: 'Ninguna ejecución activa encontrada.',
                components: []
            });
        }
        return true;
    }

    if (interaction.customId.startsWith('clear_status_config_')) {
        await handleClearStatusConfig(interaction);
    }

    if (interaction.customId.startsWith('stop_status_rotation_')) {
        const userId = interaction.customId.replace('stop_status_rotation_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({
                content: 'Tú no puedes detener la ejecución de otro usuario.',
                ephemeral: true
            });
            return true;
        }

        await interaction.deferUpdate();
        const stopped = await pararAlternancia(userId);

        if (stopped) {
            await interaction.editReply({
                content: 'Alternância de status parada con éxito!',
                components: []
            });
        } else {
            await interaction.editReply({
                content: 'Ninguna alternância activa encontrada.',
                components: []
            });
        }
        return true;
    }

    if (interaction.customId.startsWith('stop_flood_')) {
        const parts = interaction.customId.replace('stop_flood_', '').split('_');
        const userId = parts[0];
        const servidorId = parts[1];

        if (interaction.user.id !== userId) {
            await interaction.reply({
                content: 'Tú no puedes detener la ejecución de otro usuario.',
                ephemeral: true
            });
            return true;
        }

        await interaction.deferUpdate();
        const stopped = await stopChannelFlooder(userId, servidorId);

        if (stopped) {
            await interaction.editReply({
                content: 'Flood detenido con éxito!',
                components: []
            });
        } else {
            await interaction.editReply({
                content: 'Ninguno flood activo encontrado.',
                components: []
            });
        }
        return true;
    }

    // ——— Flow: panel público → sesión privada ———
    if (interaction.customId === 'flow_public_tools') {
        const { denyIfBlocked, isOwner } = require('../Functions/accessGuard');
        if (await denyIfBlocked(interaction)) return true;

        const { loadTokens } = require('../Functions/tokenManager');
        const { userHasActivePlan } = require('../Functions/keysManager');
        const { createFuncoesPanel } = require('../Functions/funcoesPanel');
        const userId = interaction.user.id;

        if (!loadTokens()[userId]) {
            await interaction.reply({
                content: 'Vincula sua cuenta em **Cuenta** no panel antes de usar as tools.',
                ephemeral: true
            });
            return true;
        }

        try {
            if (!userHasActivePlan(userId) && !isOwner(userId)) {
                await interaction.reply({
                    content: 'Plan inactivo. Use **Key** no panel para canjear.',
                    ephemeral: true
                });
                return true;
            }
        } catch {
            await interaction.reply({ content: 'Error ao verificar plan.', ephemeral: true });
            return true;
        }

        await interaction.reply(createFuncoesPanel(interaction));
        return true;
    }

    if (interaction.customId === 'flow_public_conta') {
        const { denyIfBlocked } = require('../Functions/accessGuard');
        if (await denyIfBlocked(interaction)) return true;
        const { createContaPanel } = require('../Functions/funcoesPanel');
        await interaction.reply(createContaPanel(interaction));
        return true;
    }

    if (interaction.customId === 'flow_public_key') {
        const { denyIfBlocked } = require('../Functions/accessGuard');
        if (await denyIfBlocked(interaction)) return true;
        const { createKeyPanel } = require('../Functions/funcoesPanel');
        await interaction.reply(createKeyPanel(interaction));
        return true;
    }

    if (interaction.customId === 'flow_public_admin') {
        const { isOwner } = require('../Functions/accessGuard');
        if (!isOwner(interaction.user.id)) {
            await interaction.reply({
                content: 'Solo o dueño pode abrir o Admin.',
                ephemeral: true
            });
            return true;
        }
        const { createConfigPanel } = require('../Functions/adminPanel');
        await interaction.reply(createConfigPanel(interaction));
        return true;
    }

    if (interaction.customId === 'flow_tools_hub' || interaction.customId.startsWith('funcoes_cat_') || interaction.customId.startsWith('flow_tools_cat_')) {
        if (interaction.customId === 'flow_tools_hub') {
            const { createFuncoesPanel } = require('../Functions/funcoesPanel');
            await interaction.update(createFuncoesPanel(interaction));
            return true;
        }
        const categoryId = interaction.customId
            .replace('flow_tools_cat_', '')
            .replace('funcoes_cat_', '');
        const { createCategoriaPanel } = require('../Functions/funcoesPanel');
        await interaction.update(createCategoriaPanel(interaction, categoryId));
        return true;
    }

    if (interaction.customId === 'flow_conta_token' || interaction.customId === 'painel_token') {
        return await handlePainelTokenButton(interaction);
    }

    if (interaction.customId === 'flow_conta_remover') {
        const { removeToken } = require('../Functions/tokenManager');
        const removed = removeToken(interaction.user.id);
        await interaction.reply({
            content: removed ? 'Token eliminado de tu sesión.' : 'Ningún token vinculado.',
            ephemeral: true
        });
        return true;
    }

    if (interaction.customId === 'flow_key_resgatar' || interaction.customId === 'painel_resgatar_key') {
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

        const modal = new ModalBuilder()
            .setCustomId('modal_resgatar_key')
            .setTitle('Flow · Canjear Key');

        const keyInput = new TextInputBuilder()
            .setCustomId('key_input')
            .setLabel('Sua key')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('FLOW-XXXX...')
            .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(keyInput));
        await interaction.showModal(modal);
        return true;
    }

    if (interaction.customId === 'flow_session_close' || interaction.customId === 'painel_voltar' || interaction.customId === 'voltar_painel_principal') {
        try {
    
            await interaction.deleteReply();
        } catch {
            try {
                const { TextDisplayBuilder, ContainerBuilder, MessageFlags } = require('discord.js');
                const c = new ContainerBuilder().addTextDisplayComponents(
                    new TextDisplayBuilder({ content: '-# Sesión cerrada. Use o panel do canal.' })
                );
                await interaction.editReply({
                    components: [c.toJSON()],
                    files: [],
                    flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
                });
            } catch {
                await interaction.reply({
                    content: 'Sesión cerrada. Use o panel do canal.',
                    ephemeral: true
                }).catch(() => {});
            }
        }
        return true;
    }

    if (interaction.customId === 'clonar_servidor') {
        const { isUserBlacklisted } = require('../Functions/blacklistManager');
        
        if (isUserBlacklisted(interaction.user.id)) {
            await interaction.reply({
                content: 'Tú está banido do Flow Tools. Se for um error, contate a equipo.',
                ephemeral: true
            });
            return true;
        }

        const { isFerramentaEmManutencao } = require('../Functions/maintenanceManager');
        const config = require('../Functions/configLoader');
        const isOwner = config.ownerId.includes(interaction.user.id);

        if (isFerramentaEmManutencao('clonar_servidor') && !isOwner) {
            await interaction.reply({
                content: '¡Esta herramienta está en mantenimiento!\n-# Espere finalizar a mantenimiento, para utilizar.',
                ephemeral: true
            });
            return true;
        }

        return await handleClonarServidorButton(interaction);
    }

    if (interaction.customId === 'divulgacao_configurar') {
        return await handleDivulgacaoConfigurarButton(interaction);
    }

    if (interaction.customId === 'divulgacao_iniciar') {
        return await handleDivulgacaoIniciarButton(interaction);
    }

    if (interaction.customId === 'divulgacao_voltar') {
        return await handleDivulgacaoVoltarButton(interaction);
    }

    if (interaction.customId === 'divulgacao_reset') {
        return await handleDivulgacaoResetButton(interaction);
    }

    if (interaction.customId === 'divulgacao_editar_mensagem') {
        return await handleDivulgacaoEditarMensagemButton(interaction);
    }

    if (interaction.customId === 'divulgacao_definir_content') {
        return await handleDivulgacaoDefinirContentButton(interaction);
    }

    if (interaction.customId === 'divulgacao_limpar_content') {
        return await handleDivulgacaoLimparContentButton(interaction);
    }

    if (interaction.customId === 'divulgacao_definir_embed') {
        return await handleDivulgacaoDefinirEmbedButton(interaction);
    }

    if (interaction.customId === 'divulgacao_limpar_embed') {
        return await handleDivulgacaoLimparEmbedButton(interaction);
    }

    if (interaction.customId === 'divulgacao_voltar_painel') {
        return await handleDivulgacaoVoltarPainelButton(interaction);
    }

    if (interaction.customId === 'divulgacao_botoes') {
        return await handleDivulgacaoBotoesButton(interaction);
    }

    if (interaction.customId === 'divulgacao_limpar_botoes') {
        return await handleDivulgacaoLimparBotoesButton(interaction);
    }



    if (interaction.customId === 'divulgacao_preview') {
        return await handleDivulgacaoPreviewButton(interaction);
    }

    if (interaction.customId === 'divulgacao_limpar_config') {
        return await handleDivulgacaoLimparConfigButton(interaction);
    }



    if (interaction.customId === 'divulgacao_voltar_funcoes') {
        return await handleDivulgacaoVoltarFuncoesButton(interaction);
    }

    if (interaction.customId.startsWith('parar_divulgacao_')) {
        const parts = interaction.customId.replace('parar_divulgacao_', '').split('_');
        const userId = parts[0];
        const servidorId = parts[1];

        if (interaction.user.id !== userId) {
            await interaction.reply({
                content: 'Tú não pode detener a ejecución de outro usuario.',
                ephemeral: true
            });
            return true;
        }


        await interaction.deferUpdate();
        await interaction.deferUpdate();
        const stopped = await pararDivulgacao(userId, servidorId);

        if (stopped) {
            await interaction.editReply({
                content: '**Divulgación interrompida!**\n\n-# configuraciones resetadas.',
                components: []
            });
        } else {
            await interaction.editReply({
                content: 'Ninguna divulgação activa encontrada.',
                components: []
            });
        }
        return true;
    }

    if (interaction.customId.startsWith('stop_dm_cleaner_')) {
        const userId = interaction.customId.replace('stop_dm_cleaner_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopDMCleaner(userId);
        removeExecution(userId, 'dm_cleaner');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_dm_closer_')) {
        const userId = interaction.customId.replace('stop_dm_closer_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopDMCloser(userId);
        removeExecution(userId, 'dm_closer');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_friend_remover_')) {
        const userId = interaction.customId.replace('stop_friend_remover_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopFriendRemover(userId);
        removeExecution(userId, 'friend_remover');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_group_leaver_')) {
        const userId = interaction.customId.replace('stop_group_leaver_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopGroupLeaver(userId);
        removeExecution(userId, 'group_leaver');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_server_leaver_')) {
        const userId = interaction.customId.replace('stop_server_leaver_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopServerLeaver(userId);
        removeExecution(userId, 'server_leaver');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_server_cleaner_')) {
        const userId = interaction.customId.replace('stop_server_cleaner_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopServerCleaner(userId);
        removeExecution(userId, 'server_cleaner');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_message_extractor_')) {
        const userId = interaction.customId.replace('stop_message_extractor_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopMessageExtractor(userId);
        removeExecution(userId, 'message_extractor');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('stop_server_cloner_')) {
        const userId = interaction.customId.replace('stop_server_cloner_', '');
        if (interaction.user.id !== userId) {
            await interaction.reply({ content: 'Tú não pode detener a ejecución de outro usuario.', ephemeral: true });
            return true;
        }

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await stopServerCloner(userId);
        removeExecution(userId, 'server_cloner');
        await interaction.editReply({ content: '**Ejecución parada!**', components: [] });
        return true;
    }

    if (interaction.customId.startsWith('confirmar_clonagem_')) {
        return await handleConfirmarClonagemButton(interaction);
    }

    if (interaction.customId === 'cancelar_clonagem') {
        return await handleCancelarClonagemButton(interaction);
    }

    if (interaction.customId === 'config_gerenciar_tools') {

        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await interaction.editReply(createGerenciarToolsPanel(interaction));
        return true;
    }

    if (interaction.customId === 'config_definicoes') {

        const { createLogsPanel } = require('../Functions/logsConfigManager');
        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await interaction.editReply(createLogsPanel(interaction));
        return true;
    }

    if (interaction.customId === 'toggle_manutencao') {
        toggleMaintenance();
        await interaction.update(createGerenciarToolsPanel(interaction));
        return true;
    }

    if (interaction.customId === 'config_criar_keys') {

        const { createAdminKeysPanel } = require('../Functions/adminSystem');
        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await interaction.editReply(createAdminKeysPanel(interaction));
        return true;
    }

    // ─── /admin UI ───────────────────────────────────────────
    if (interaction.customId.startsWith('admin_')) {
        const { isOwner } = require('../Functions/accessGuard');
        if (!isOwner(interaction.user.id)) {
            await interaction.reply({ content: 'Solo o dueño.', ephemeral: true });
            return true;
        }

        const admin = require('../Functions/adminSystem');

        if (interaction.customId === 'admin_hub') {
            await interaction.update(admin.createAdminHub(interaction));
            return true;
        }
        if (interaction.customId === 'admin_keys_hub') {
            await interaction.update(admin.createAdminKeysPanel(interaction));
            return true;
        }
        if (interaction.customId === 'admin_users_hub') {
            await interaction.update(admin.createAdminUsersPanel(interaction));
            return true;
        }
        if (interaction.customId === 'admin_stats') {
            await interaction.update(admin.createAdminStatsPanel(interaction));
            return true;
        }
        if (interaction.customId === 'admin_keys_generate') {
            return await admin.showGenerateKeysModal(interaction);
        }
        if (interaction.customId === 'admin_keys_list') {
            return await admin.listKeysPreview(interaction);
        }
        if (interaction.customId === 'admin_keys_export') {
            return await admin.exportAvailableKeys(interaction);
        }
        if (interaction.customId === 'admin_keys_revoke') {
            return await admin.showRevokeKeyModal(interaction);
        }
        if (interaction.customId === 'admin_keys_purge') {
            const { purgeAvailableKeys } = require('../Functions/keysManager');
            const n = purgeAvailableKeys();
            await interaction.reply({ content: `**${n}** keys disponibles removidas.`, ephemeral: true });
            return true;
        }
        if (interaction.customId === 'admin_lookup_key') {
            return await admin.showLookupKeyModal(interaction);
        }
        if (interaction.customId === 'admin_lookup_user') {
            return await admin.showLookupUserModal(interaction);
        }
        if (interaction.customId === 'admin_users_export') {
            return await admin.exportUsers(interaction);
        }
        if (interaction.customId === 'admin_users_extend') {
            return await admin.showExtendUserModal(interaction);
        }
        if (interaction.customId === 'admin_users_remove') {
            return await admin.showRemoveUserModal(interaction);
        }
        if (interaction.customId === 'admin_sistema') {
            await interaction.update(createGerenciarToolsPanel(interaction));
            return true;
        }
    }

    if (interaction.customId === 'config_blacklist') {

        const { createBlacklistPanel } = require('../Functions/blacklistHandler');
        await interaction.deferUpdate();
        await interaction.deferUpdate();
        await interaction.editReply(createBlacklistPanel(interaction));
        return true;
    }

    if (interaction.customId === 'blacklist_adicionar') {
        const { handleBlacklistAdicionarButton } = require('../Functions/blacklistHandler');
        return await handleBlacklistAdicionarButton(interaction);
    }

    if (interaction.customId === 'blacklist_remover') {
        const { handleBlacklistRemoverButton } = require('../Functions/blacklistHandler');
        return await handleBlacklistRemoverButton(interaction);
    }

    if (interaction.customId === 'blacklist_ver') {
        const { handleBlacklistVerButton } = require('../Functions/blacklistHandler');
        return await handleBlacklistVerButton(interaction);
    }

    if (interaction.customId === 'criar_keys') {
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, LabelBuilder, RoleSelectMenuBuilder } = require('discord.js');

        const modal = new ModalBuilder()
            .setCustomId('modal_criar_keys')
            .setTitle('Criar Keys');

        const quantidadeInput = new TextInputBuilder()
            .setCustomId('quantidade_keys')
            .setLabel('Quantas Keys deseja criar?')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Ex: 5')
            .setRequired(true);

        const duracaoInput = new TextInputBuilder()
            .setCustomId('duracao_plano')
            .setLabel('Duración do plan')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Ex: 1d, 2h, 30m ou 1d 2h 30m')
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(quantidadeInput),
            new ActionRowBuilder().addComponents(duracaoInput)
        );

        modal.addLabelComponents(
            new LabelBuilder()
                .setLabel('rol que irá receber')
                .setRoleSelectMenuComponent(
                    new RoleSelectMenuBuilder()
                        .setCustomId('cargo_select')
                        .setRequired(true)
                )
        );

        await interaction.showModal(modal);
        return true;
    }

    if (interaction.customId === 'expirar_keys' || interaction.customId === 'criar_keys') {
        // legado → nuevo fluxo admin
        const admin = require('../Functions/adminSystem');
        if (interaction.customId === 'criar_keys') {
            return await admin.showGenerateKeysModal(interaction);
        }
        const { purgeAvailableKeys } = require('../Functions/keysManager');
        const cantidad = purgeAvailableKeys();
        await interaction.update(admin.createAdminKeysPanel(interaction));
        await interaction.followUp({
            content: `**${cantidad}** keys disponibles removidas.`,
            ephemeral: true
        });
        return true;
    }

    if (interaction.customId === 'voltar_config_principal') {
        const { createConfigPanel } = require('../Functions/adminPanel');
        await interaction.update(createConfigPanel(interaction));
        return true;
    }

    if (interaction.customId === 'remover_oauth2') {
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        const { tokenIsValid } = require('../Functions/tokenManager');

        if (!tokenIsValid(interaction.user.id)) {
            await interaction.reply({ content: 'Token inválido!', ephemeral: true });
            return true;
        }

        ({ ephemeral: true });

        const { startOAuthRemover } = require('../Functions/oauthRemover');
        const logs = await startOAuthRemover(interaction.user.id);

        if (logs.error) {
            await interaction.editReply(logs.error);
            return true;
        }

        if (logs.noBotsFound) {
            await interaction.editReply('Eita, parece que tú e sortudo e não tem bots que tem permissão na sua cuenta ou está conectado nela.');
            return true;
        }

        const { MessageButton, MessageActionRow } = require('discord.js');
        const stopButton = new MessageButton()
            .setCustomId(`stop_execution_oauth_remover`)
            .setLabel('detener')
            .setStyle('DANGER');

        await interaction.editReply({
            content: `Processo de eliminar Auth iniciado\n\n-# Auths Detectados: ${logs.detectedAuths}\n-# Bots desatourizados: ${logs.lastRevokedBot}`,
            components: [new MessageActionRow().addComponents(stopButton)],
            ephemeral: true
        });
        return true;
    }


    if (interaction.customId === 'stop_execution_channel_flooder') {
        const { stopChannelFlooder } = require('../Functions/channelFlooder');
        const stopped = stopChannelFlooder(interaction.user.id);

        if (stopped) {
            await interaction.update({
                content: 'Ejecución parada!',
                components: []
            });
        } else {
            await interaction.reply({
                content: 'Ninguna ejecución activa encontrada.',
                ephemeral: true
            });
        }
        return;
    }

    if (interaction.customId === 'stop_execution_oauth_remover') {
        const { stopOAuthRemover } = require('../Functions/oauthRemover');
        const stopped = stopOAuthRemover(interaction.user.id);

        if (stopped) {
            await interaction.update({
                content: 'Ejecución parada!',
                components: []
            });
        } else {
            await interaction.reply({
                content: 'Ninguna ejecución activa encontrada.',
                ephemeral: true
            });
        }
        return;
    }

    if (interaction.customId === 'rpc_configurar') {
        const { handleRichPresenceConfigurarButton } = require('../Functions/richPresenceHandler');
        return await handleRichPresenceConfigurarButton(interaction);
    }

    if (interaction.customId === 'rpc_limpar') {
        const { handleRichPresenceLimparButton } = require('../Functions/richPresenceHandler');
        return await handleRichPresenceLimparButton(interaction);
    }

    if (interaction.customId === 'rpc_parar') {
        const { handleRichPresencePararButton } = require('../Functions/richPresenceHandler');
        return await handleRichPresencePararButton(interaction);
    }

    if (interaction.customId === 'rpc_ligar') {
        const { handleRichPresenceLigarButton } = require('../Functions/richPresenceHandler');
        return await handleRichPresenceLigarButton(interaction);
    }

    if (interaction.customId === 'rpc_reiniciar') {
        const { handleRichPresenceReiniciarButton } = require('../Functions/richPresenceHandler');
        return await handleRichPresenceReiniciarButton(interaction);
    }

    if (interaction.customId === 'autobump_configurar') {
        const { handleAutoBumpConfigurarButton } = require('../Functions/autoBumpHandler');
        return await handleAutoBumpConfigurarButton(interaction);
    }

    if (interaction.customId === 'autobump_resetar') {
        const { handleAutoBumpResetarButton } = require('../Functions/autoBumpHandler');
        return await handleAutoBumpResetarButton(interaction);
    }

    if (interaction.customId === 'autobump_ativar') {
        const { handleAutoBumpAtivarButton } = require('../Functions/autoBumpHandler');
        return await handleAutoBumpAtivarButton(interaction);
    }

    if (interaction.customId === 'autobump_desativar') {
        const { handleAutoBumpDesativarButton } = require('../Functions/autoBumpHandler');
        return await handleAutoBumpDesativarButton(interaction);
    }

    if (interaction.customId === 'rpc_config_botoes') {
        const { handleRpcConfigBotoesButton } = require('../Functions/richPresenceHandler');
        return await handleRpcConfigBotoesButton(interaction);
    }

    if (interaction.customId === 'rpc_criar_botao') {
        const { handleRpcCriarBotaoButton } = require('../Functions/richPresenceHandler');
        return await handleRpcCriarBotaoButton(interaction);
    }

    if (interaction.customId === 'rpc_remover_botao') {
        const { handleRpcRemoverBotaoButton } = require('../Functions/richPresenceHandler');
        return await handleRpcRemoverBotaoButton(interaction);
    }

    if (interaction.customId === 'rpc_resetar_botoes') {
        const { handleRpcResetarBotoesButton } = require('../Functions/richPresenceHandler');
        return await handleRpcResetarBotoesButton(interaction);
    }

    if (interaction.customId === 'voltar_rpc') {
        const { handleVoltarRpcButton } = require('../Functions/richPresenceHandler');
        return await handleVoltarRpcButton(interaction);
    }

    if (interaction.customId === 'voice_farmer_configurar') {
        return await handleVoiceFarmerConfigurar(interaction);
    }

    if (interaction.customId === 'voice_farmer_iniciar') {
        return await handleVoiceFarmerIniciar(interaction);
    }

    if (interaction.customId === 'voice_farmer_parar') {
        return await handleVoiceFarmerParar(interaction);
    }

    if (interaction.customId === 'voice_farmer_audio') {
        return await handleVoiceFarmerAudio(interaction);
    }

    if (interaction.customId === 'status_rotator_configurar') {
        return await handleStatusRotatorConfigurar(interaction);
    }

    if (interaction.customId === 'status_rotator_iniciar') {
        return await handleStatusRotatorIniciar(interaction);
    }

    if (interaction.customId === 'status_rotator_parar') {
        return await handleStatusRotatorParar(interaction);
    }

    if (interaction.customId === 'status_rotator_preview') {
        return await handleStatusRotatorPreview(interaction);
    }

    if (interaction.customId === 'status_rotator_limpar') {
        return await handleStatusRotatorLimpar(interaction);
    }

    if (interaction.customId === 'voltar_funcoes') {
        const { createFuncoesPanel } = require('../Functions/funcoesPanel');
        await interaction.update(createFuncoesPanel(interaction));
        return true;
    }

    // legado: painel_funcoes
    if (interaction.customId === 'painel_funcoes') {
        const { denyIfBlocked, isOwner } = require('../Functions/accessGuard');
        if (await denyIfBlocked(interaction)) return true;
        const { loadTokens } = require('../Functions/tokenManager');
        const { userHasActivePlan } = require('../Functions/keysManager');
        const { createFuncoesPanel } = require('../Functions/funcoesPanel');
        const userId = interaction.user.id;
        if (!loadTokens()[userId]) {
            await interaction.reply({ content: 'Use **Cuenta** no panel primero.', ephemeral: true });
            return true;
        }
        if (!userHasActivePlan(userId) && !isOwner(userId)) {
            await interaction.reply({ content: 'Canje uma key em **Key** no panel.', ephemeral: true });
            return true;
        }
        if (interaction.message?.flags?.has?.(MessageFlags.Ephemeral)) {
            await interaction.update(createFuncoesPanel(interaction));
        } else {
            await interaction.reply(createFuncoesPanel(interaction));
        }
        return true;
    }

    if (interaction.customId === 'config_gerenciar_rpc') {
        const { handleAdminRpcButton } = require('../Functions/adminRpcManager');
        return await handleAdminRpcButton(interaction);
    }

    if (interaction.customId.startsWith('admin_rpc_ligar_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_ligar_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'ligar', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_parar_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_parar_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'detener', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_reiniciar_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_reiniciar_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'reiniciar', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_config_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_config_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'config', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_botoes_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_botoes_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'botoes', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_tempo_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_tempo_', '');
        const { handleAdminRpcAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcAction(interaction, 'tempo', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_adicionar_tempo_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_adicionar_tempo_', '');
        const { handleAdminRpcTempoAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcTempoAction(interaction, 'adicionar', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_remover_tempo_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_remover_tempo_', '');
        const { handleAdminRpcTempoAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcTempoAction(interaction, 'eliminar', targetUserId);
    }

    if (interaction.customId.startsWith('admin_rpc_setar_tempo_')) {
        const targetUserId = interaction.customId.replace('admin_rpc_setar_tempo_', '');
        const { handleAdminRpcTempoAction } = require('../Functions/adminRpcManager');
        return await handleAdminRpcTempoAction(interaction, 'setar', targetUserId);
    }

    if (interaction.customId.startsWith('voltar_admin_rpc_')) {
        const targetUserId = interaction.customId.replace('voltar_admin_rpc_', '');
        const { showAdminRpcPanel } = require('../Functions/adminRpcManager');

        await showAdminRpcPanel(interaction, targetUserId);
        return true;
    }

    if (interaction.customId === 'voltar_config_admin') {
        const { createConfigPanel } = require('../Functions/adminPanel');
        await interaction.update(createConfigPanel(interaction));
        return true;
    }

    if (interaction.customId === 'ai_server_confirmar') {
        const { handleAiServerConfirmar } = require('../Functions/aiServerCreator');
        return await handleAiServerConfirmar(interaction);
    }

    if (interaction.customId === 'ai_server_aperfeicoar') {
        const { handleAiServerAperfeicoar } = require('../Functions/aiServerCreator');
        return await handleAiServerAperfeicoar(interaction);
    }

    if (interaction.customId === 'ai_server_cancelar') {
        const { handleAiServerCancelar } = require('../Functions/aiServerCreator');
        return await handleAiServerCancelar(interaction);
    }

    if (interaction.customId === 'ai_server_criar_conta') {
        const { handleAiServerCriarConta } = require('../Functions/aiServerCreator');
        return await handleAiServerCriarConta(interaction);
    }

    return false;
}

module.exports = { handlePainelButtons };