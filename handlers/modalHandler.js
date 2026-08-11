const { handlePainelTokenModal } = require('../Functions/tokenManager');
const { handleClonarServidorModal } = require('../Functions/serverCloner');
const { handleLimparDmsModal } = require('../Functions/dmCleaner');
const { handleClonarSiteModal } = require('../Functions/siteCloner');
const { handleSairServidoresModal } = require('../Functions/serverLeaver');
const { handleLimparMensagensServidoresModal } = require('../Functions/serverCleaner');
const { handleFarmCallModal } = require('../Functions/voiceFarmer');
const { handleFlodarCanaisModal } = require('../Functions/channelFlooder');
const { handleExtrairMensagensModal } = require('../Functions/messageExtractor');
const { handleAlternarStatusModal } = require('../Functions/statusRotator');
const { handleBackupMensagensModal } = require('../Functions/messageBackup');
const { handleLogsConfigModal } = require('../Eventos/logsConfig');
const { handleDivulgacaoConfigModal, handleDivulgacaoContentModal, handleDivulgacaoEmbedModal, handleDivulgacaoBotoesModal } = require('../Functions/divulgationSystem');

async function handlePainelModals(interaction) {
    if (interaction.customId === 'modal_painel_token') {
        return await handlePainelTokenModal(interaction);
    }

    if (interaction.customId === 'modal_limpar_dms') {
        const { loadTokens } = require('../Functions/tokenManager');
        const tokens = loadTokens();
        const token = tokens[interaction.user.id];
        return await handleLimparDmsModal(interaction, token);
    }

    if (interaction.customId === 'modal_clonar_servidor') {
        return await handleClonarServidorModal(interaction);
    }

    if (interaction.customId === 'modal_clonar_site') {
        return await handleClonarSiteModal(interaction);
    }

    if (interaction.customId === 'modal_sair_servidores') {
        return await handleSairServidoresModal(interaction);
    }

    if (interaction.customId === 'modal_limpar_mensagens_servidores') {
        return await handleLimparMensagensServidoresModal(interaction);
    }

    if (interaction.customId === 'modal_farm_call') {
        return await handleFarmCallModal(interaction);
    }

    if (interaction.customId === 'modal_flodar_canais') {
        return await handleFlodarCanaisModal(interaction);
    }

    if (interaction.customId === 'modal_extrair_mensagens') {
        return await handleExtrairMensagensModal(interaction);
    }

    if (interaction.customId === 'modal_alternar_status') {
        return await handleAlternarStatusModal(interaction);
    }

    if (interaction.customId === 'modal_backup_mensagens') {
        return await handleBackupMensagensModal(interaction);
    }

    if (interaction.customId === 'modal_divulgacao_configurar') {
        return await handleDivulgacaoConfigModal(interaction);
    }

    if (interaction.customId === 'modal_divulgacao_content') {
        return await handleDivulgacaoContentModal(interaction);
    }

    if (interaction.customId === 'modal_divulgacao_embed') {
        return await handleDivulgacaoEmbedModal(interaction);
    }

    if (interaction.customId === 'modal_divulgacao_botoes') {
        return await handleDivulgacaoBotoesModal(interaction);
    }



    if (interaction.customId === 'admin_modal_generate_keys') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleGenerateKeysModal(interaction);
    }
    if (interaction.customId === 'admin_modal_revoke_key') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleRevokeKeyModal(interaction);
    }
    if (interaction.customId === 'admin_modal_lookup_key') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleLookupKeyModal(interaction);
    }
    if (interaction.customId === 'admin_modal_lookup_user') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleLookupUserModal(interaction);
    }
    if (interaction.customId === 'admin_modal_extend_user') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleExtendUserModal(interaction);
    }
    if (interaction.customId === 'admin_modal_remove_user') {
        const admin = require('../Functions/adminSystem');
        return await admin.handleRemoveUserModal(interaction);
    }

    if (interaction.customId === 'modal_criar_keys') {
        // legado — redireciona para API nova
        const { createKeys } = require('../Functions/keysManager');
        const { AttachmentBuilder } = require('discord.js');

        const cantidad = parseInt(interaction.fields.getTextInputValue('quantidade_keys'), 10);
        const duracao = interaction.fields.getTextInputValue('duracao_plano');
        const selectedRoles = interaction.fields.fields.get('cargo_select')?.roles;
        const cargoId = selectedRoles ? Array.from(selectedRoles.keys())[0] : null;

        if (!cargoId) {
            await interaction.reply({ content: 'Ninguno rol foi selecionado!', ephemeral: true });
            return true;
        }
        if (isNaN(cantidad) || cantidad < 1) {
            await interaction.reply({ content: '¡Cantidad inválida!', ephemeral: true });
            return true;
        }

        try {
            const result = createKeys({
                cantidad,
                roleId: cargoId,
                duracao,
                createdBy: interaction.user.id
            });
            const attachment = new AttachmentBuilder(
                Buffer.from(result.codes.join('\n'), 'utf-8'),
                { name: `flow-keys-${result.batchId}.txt` }
            );
            await interaction.reply({
                content: `**${result.codes.length}** keys · lote \`${result.batchId}\`\n-# Cargo: <@&${cargoId}> · **${result.keys[0].durationLabel}**`,
                files: [attachment],
                ephemeral: true
            });
        } catch (e) {
            await interaction.reply({ content: `Error: ${e.message}`, ephemeral: true });
        }
        return true;
    }

    if (interaction.customId === 'modal_resgatar_key') {
        const { resgatarKey } = require('../Functions/keysManager');
        const userId = interaction.user.id;
        const keyString = interaction.fields.getTextInputValue('key_input').trim();

        const result = await resgatarKey(keyString, userId, interaction.client);

        // Só resposta privada — nunca altera o panel público do canal
        await interaction.reply({
            content: result.success
                ? `${result.message}\n-# Duración: **${result.duracao}**\n-# Agora use **Tools** no panel.`
                : result.message,
            ephemeral: true
        });

        return true;
    }

    if (interaction.customId.startsWith('modal_log_config_')) {
        const { handleLogsConfigModal } = require('../Functions/logsConfigManager');
        return await handleLogsConfigModal(interaction);
    }

    if (interaction.customId === 'modal_logs_config') {
        return await handleLogsConfigModal(interaction);
    }

    if (interaction.customId === 'modal_rpc_config') {
        const { handleRichPresenceConfigModal } = require('../Functions/richPresenceHandler');
        return await handleRichPresenceConfigModal(interaction);
    }

    if (interaction.customId === 'modal_rpc_criar_botao') {
        const { handleRpcCriarBotaoModal } = require('../Functions/richPresenceHandler');
        return await handleRpcCriarBotaoModal(interaction);
    }

    if (interaction.customId.startsWith('modal_rpc_editar_botao_')) {
        const { handleRpcEditarBotaoModal } = require('../Functions/richPresenceHandler');
        const buttonIndex = parseInt(interaction.customId.replace('modal_rpc_editar_botao_', ''));
        return await handleRpcEditarBotaoModal(interaction, buttonIndex);
    }

    if (interaction.customId === 'modal_rpc_remover_botao') {
        const { handleRpcRemoverBotaoModal } = require('../Functions/richPresenceHandler');
        return await handleRpcRemoverBotaoModal(interaction);
    }

    if (interaction.customId === 'modal_autobump_config') {
        const { handleAutoBumpConfigModal } = require('../Functions/autoBumpHandler');
        return await handleAutoBumpConfigModal(interaction);
    }

    if (interaction.customId === 'modal_blacklist_adicionar') {
        const { handleBlacklistAdicionarModal } = require('../Functions/blacklistHandler');
        return await handleBlacklistAdicionarModal(interaction);
    }

    if (interaction.customId === 'modal_blacklist_remover') {
        const { handleBlacklistRemoverModal } = require('../Functions/blacklistHandler');
        return await handleBlacklistRemoverModal(interaction);
    }

    if (interaction.customId === 'modal_admin_rpc_select') {
        const { handleAdminRpcSelectModal } = require('../Functions/adminRpcManager');
        return await handleAdminRpcSelectModal(interaction);
    }

    if (interaction.customId.startsWith('modal_admin_rpc_config_')) {
        const targetUserId = interaction.customId.replace('modal_admin_rpc_config_', '');
        const { handleAdminRpcConfigModal } = require('../Functions/adminRpcManager');
        return await handleAdminRpcConfigModal(interaction, targetUserId);
    }

    if (interaction.customId.startsWith('modal_admin_rpc_tempo_')) {
        const parts = interaction.customId.replace('modal_admin_rpc_tempo_', '').split('_');
        const action = parts[0];
        const targetUserId = parts[1];
        const { handleAdminRpcTempoModal } = require('../Functions/adminRpcManager');
        return await handleAdminRpcTempoModal(interaction, action, targetUserId);
    }

    if (interaction.customId === 'modal_ai_server_creator') {
        const { handleAiServerCreatorModal } = require('../Functions/aiServerCreator');
        return await handleAiServerCreatorModal(interaction);
    }

    if (interaction.customId === 'modal_ai_server_aperfeicoar') {
        const { handleAiServerAperfeicoarModal } = require('../Functions/aiServerCreator');
        return await handleAiServerAperfeicoarModal(interaction);
    }

    return false;
}

module.exports = { handlePainelModals };