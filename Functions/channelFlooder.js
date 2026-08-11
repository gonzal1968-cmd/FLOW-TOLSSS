const axios = require('axios');
const { setUserData, getUserData, deleteUserData } = require('./databaseManager');
const { loadTokens, validateToken } = require('./tokenManager');
const { checkTokenValidity } = require('./validationHelper');
const { ModalBuilder, ActionRowBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

const activeFloods = new Map();

function setExecutionActive(userId, functionName) {
    const { setExecutionActive: setExec } = require('./executionManager');
    setExec(userId, functionName);
}

function removeExecution(userId, functionName) {
    const { removeExecution: removeExec } = require('./executionManager');
    removeExec(userId, functionName);
}

function isExecutionActive(userId, functionName) {
    const { isExecutionActive: isExec } = require('./executionManager');
    return isExec(userId, functionName);
}

async function flodarCanais(interaction, token, servidorId, canaisIds = [], mensaje, cantidad = null, userId) {
    try {
        const floodKey = `${userId}_${servidorId}`;

        if (activeFloods.has(floodKey)) {
            const controller = activeFloods.get(floodKey);
            controller.abort();
            activeFloods.delete(floodKey);
            deleteUserData('channelFlooder', userId);
            await interaction.editReply({
                content: 'Essa ação já está sendo executada, clique no botão abaixo para finalizar. \n\n " detener Ejecución "',
                components: [{
                    type: 1,
                    components: [{
                        type: 2,
                        label: 'detener Ejecución',
                        style: 4,
                        custom_id: `stop_flood_${userId}_${servidorId}`
                    }]
                }]
            });
            return;
        }

        const headers = {
            'Authorization': token,
            'Content-Type': 'application/json'
        };

        let serverResponse;
        try {
            serverResponse = await axios.get(`https://discord.com/api/v10/guilds/${servidorId}`, { headers });
        } catch (error) {
            if (error.response && error.response.status === 404) {
                await interaction.editReply({
                    content: '¡Ops! Parece que o servidor que tú colocou o ID não foi encontrado.\n-# Certifique-se que a cuenta está no servidor que deseja Flodar'
                });
                return;
            }
            throw error;
        }

        if (serverResponse.status !== 200) {
            await interaction.editReply({
                content: 'servidor não encontrado ou tú não tem acesso a ele.'
            });
            return;
        }

        const channelsResponse = await axios.get(`https://discord.com/api/v10/guilds/${servidorId}/channels`, { headers });

        let canaisParaFlodar = channelsResponse.data.filter(channel => channel.type === 0);

        if (canaisIds && canaisIds.length > 0) {
            canaisParaFlodar = canaisParaFlodar.filter(channel => canaisIds.includes(channel.id));
        }

        if (canaisParaFlodar.length === 0) {
            await interaction.editReply({
                content: 'Ninguno canal de texto encontrado.'
            });
            return;
        }

        setUserData('channelFlooder', userId, {
            servidorId,
            canaisIds,
            mensaje,
            cantidad,
            enviadas: 0
        });

        const controller = new AbortController();
        activeFloods.set(floodKey, controller);
        setExecutionActive(userId, `flodar_canais_${servidorId}`);

        let totalMensagensEnviadas = 0;
        let rodada = 0;

        while (cantidad === null || totalMensagensEnviadas < cantidad) {
            rodada++;

            for (const canal of canaisParaFlodar) {
                if (controller.signal.aborted) {
                    await interaction.editReply({
                        content: 'Flood cancelado.'
                    });
                    removeExecution(userId, `flodar_canais_${servidorId}`);
                    return;
                }

                if (cantidad !== null && totalMensagensEnviadas >= cantidad) {
                    break;
                }

                try {
                    const mensagemData = {
                        content: mensaje
                    };

                    await axios.post(
                        `https://discord.com/api/v10/channels/${canal.id}/messages`,
                        mensagemData,
                        { headers, signal: controller.signal }
                    );

                    totalMensagensEnviadas++;

                    setUserData('channelFlooder', userId, {
                        servidorId,
                        canaisIds,
                        mensaje,
                        cantidad,
                        enviadas: totalMensagensEnviadas
                    });

                    if (totalMensagensEnviadas % 5 === 0 || (cantidad !== null && totalMensagensEnviadas >= cantidad)) {
                        await interaction.editReply({
                            content: `Mensajes enviadas: \`\`${totalMensagensEnviadas}\`\``
                        });
                    }

                    await new Promise(resolve => setTimeout(resolve, 500));

                } catch (error) {
                    if (error.name === 'AbortError') {
                        console.log('Flood aborted.');
                        removeExecution(userId, `flodar_canais_${servidorId}`);
                        return;
                    }
                    if (error.response && (error.response.status === 403 || error.response.status === 401)) {
                        console.error(`Error de permissão/autenticação ao enviar mensaje no canal ${canal.id}. Pulando canal.`);
                        continue;
                    }
                    if (error.response && error.response.status === 404) {
                        console.error(`canal ${canal.id} não encontrado. Pulando canal.`);
                        continue;
                    }
                    console.error(`Error ao enviar mensaje no canal ${canal.id}:`, error.message);
                }
            }

            if (cantidad !== null && totalMensagensEnviadas >= cantidad) {
                break;
            }
        }

        activeFloods.delete(floodKey);
        deleteUserData('channelFlooder', userId);
        removeExecution(userId, `flodar_canais_${servidorId}`);

        await interaction.editReply({
            content: `Flood concluído\nMensagens enviadas: \`\`${totalMensagensEnviadas}\`\``
        });

        const { sendLogEmbed } = require('../Eventos/logsManager');
        if (interaction.guildId) {
            await sendLogEmbed(interaction.client, userId, interaction.guildId, 'Flood de Canales');
        }

    } catch (error) {
        activeFloods.delete(`${userId}_${servidorId}`);
        deleteUserData('channelFlooder', userId);
        removeExecution(userId, `flodar_canais_${servidorId}`);

        if (error.response && error.response.status === 404) {
            await interaction.editReply({
                content: '¡Ops! Parece que o servidor que tú colocou o ID não foi encontrado.\n-# Certifique-se que a cuenta está no servidor que deseja Flodar'
            });
            return;
        }

        console.error('Error ao flodar canales:', error.message);
        await interaction.editReply({
            content: 'Error ao flodar canales. Verifique as configuraciones e tente novamente.'
        });
    }
}

async function flodarCanaisRestore(userId, token, servidorId, canaisIds, mensaje, cantidad, mensagensJaEnviadas) {
    try {
        const floodKey = `${userId}_${servidorId}`;

        if (activeFloods.has(floodKey)) {
            const controller = activeFloods.get(floodKey);
            controller.abort();
            activeFloods.delete(floodKey);
        }

        const headers = {
            'Authorization': token,
            'Content-Type': 'application/json'
        };

        const channelsResponse = await axios.get(`https://discord.com/api/v10/guilds/${servidorId}/channels`, { headers });

        let canaisParaFlodar = channelsResponse.data.filter(channel => channel.type === 0);

        if (canaisIds && canaisIds.length > 0) {
            canaisParaFlodar = canaisParaFlodar.filter(channel => canaisIds.includes(channel.id));
        }

        if (canaisParaFlodar.length === 0) {
            deleteUserData('channelFlooder', userId);
            removeExecution(userId, `flodar_canais_${servidorId}`);
            return;
        }

        const controller = new AbortController();
        activeFloods.set(floodKey, controller);
        setExecutionActive(userId, `flodar_canais_${servidorId}`);

        let totalMensagensEnviadas = mensagensJaEnviadas;

        while (cantidad === null || totalMensagensEnviadas < cantidad) {
            for (const canal of canaisParaFlodar) {
                if (controller.signal.aborted) {
                    removeExecution(userId, `flodar_canais_${servidorId}`);
                    return;
                }

                if (cantidad !== null && totalMensagensEnviadas >= cantidad) {
                    break;
                }

                try {
                    const mensagemData = {
                        content: mensaje
                    };

                    await axios.post(
                        `https://discord.com/api/v10/channels/${canal.id}/messages`,
                        mensagemData,
                        { headers, signal: controller.signal }
                    );

                    totalMensagensEnviadas++;

                    setUserData('channelFlooder', userId, {
                        servidorId,
                        canaisIds,
                        mensaje,
                        cantidad,
                        enviadas: totalMensagensEnviadas
                    });

                    await new Promise(resolve => setTimeout(resolve, 500));

                } catch (error) {
                    if (error.name === 'AbortError') {
                        removeExecution(userId, `flodar_canais_${servidorId}`);
                        return;
                    }
                    if (error.response && (error.response.status === 403 || error.response.status === 401)) {
                        console.error(`Error de permissão/autenticação ao enviar mensaje no canal ${canal.id}. Pulando canal.`);
                        continue;
                    }
                    if (error.response && error.response.status === 404) {
                        console.error(`canal ${canal.id} não encontrado. Pulando canal.`);
                        continue;
                    }
                    console.error(`Error ao enviar mensaje no canal ${canal.id}:`, error.message);
                }
            }

            if (cantidad !== null && totalMensagensEnviadas >= cantidad) {
                break;
            }
        }

        activeFloods.delete(floodKey);
        deleteUserData('channelFlooder', userId);
        removeExecution(userId, `flodar_canais_${servidorId}`);

    } catch (error) {
        console.error('Error ao restaurar flood:', error);
        activeFloods.delete(`${userId}_${servidorId}`);
        deleteUserData('channelFlooder', userId);
        removeExecution(userId, `flodar_canais_${servidorId}`);
    }
}

async function stopChannelFlooder(userId, servidorId, interaction = null) {
    const floodKey = `${userId}_${servidorId}`;
    if (activeFloods.has(floodKey)) {
        const controller = activeFloods.get(floodKey);
        controller.abort();
        activeFloods.delete(floodKey);
        deleteUserData('channelFlooder', userId);
        removeExecution(userId, `flodar_canais_${servidorId}`);

        const { sendLogEmbed } = require('../Eventos/logsManager');
        if (interaction && interaction.client && interaction.guildId) {
            await sendLogEmbed(interaction.client, userId, interaction.guildId, 'Flood de Canales');
        }

        return true;
    }
    return false;
}

async function handleFlodarCanaisModal(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const servidorId = interaction.fields.getTextInputValue('servidor_id').trim();
    const canaisIdsInput = interaction.fields.getTextInputValue('canais_ids').trim();
    const mensaje = interaction.fields.getTextInputValue('mensagem_flood').trim();
    const quantidadeInput = interaction.fields.getTextInputValue('quantidade_mensagens').trim();
    const userId = interaction.user.id;

    const tokens = loadTokens();
    const token = tokens[userId];

    if (!token) {
        await interaction.editReply({
            content: 'Token não encontrado. Configure seu token primero.'
        });
        return true;
    }

    const canaisIds = canaisIdsInput
        ? canaisIdsInput.split(',').map(id => id.trim()).filter(id => id.length > 0)
        : [];

    const cantidad = quantidadeInput ? parseInt(quantidadeInput, 10) : null;

    try {
        await interaction.editReply({
            content: 'Iniciando flood . . .'
        });

        await flodarCanais(interaction, token, servidorId, canaisIds, mensaje, cantidad, userId);
    } catch (error) {
        console.error(error);
        await interaction.editReply({
            content: `Error ao flodar canales: ${error.message}`
        });
    }
    return true;
}

async function handleFlodarCanaisSelect(interaction) {
    if (isExecutionActive(interaction.user.id, 'flodar_canais')) {
        await interaction.editReply({
            content: 'Essa ação já está sendo executada, clique no botão abaixo para finalizar.',
            components: [{
                type: 1,
                components: [{
                    type: 2,
                    label: 'detener Ejecución',
                    style: 4,
                    custom_id: 'stop_execution_flodar_canais'
                }]
            }],
            ephemeral: true
        });
        return true;
    }

    const modal = new ModalBuilder()
        .setCustomId('modal_flodar_canais')
        .setTitle('Flood de Canales');

    const servidorIdInput = new TextInputBuilder()
        .setCustomId('servidor_id')
        .setLabel('ID do servidor')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Digite o ID do servidor')
        .setRequired(true);

    const canaisIdsInput = new TextInputBuilder()
        .setCustomId('canais_ids')
        .setLabel('ID dos Canales (Opcional)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('IDs separados por vírgula (ex: 1882,192829)')
        .setRequired(false);

    const mensagemInput = new TextInputBuilder()
        .setCustomId('mensagem_flood')
        .setLabel('Mensaje que irá flodar')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Digite aqui a mensaje que irá flodar')
        .setRequired(true);

    const quantidadeInput = new TextInputBuilder()
        .setCustomId('quantidade_mensagens')
        .setLabel('Cantidad de mensaje para enviar')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Deixe vazio para flodar sem detener')
        .setRequired(false);

    const firstActionRow = new ActionRowBuilder().addComponents(servidorIdInput);
    const secondActionRow = new ActionRowBuilder().addComponents(canaisIdsInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(mensagemInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(quantidadeInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow);

    await interaction.showModal(modal);
    return true;
}

module.exports = { flodarCanais, flodarCanaisRestore, stopChannelFlooder, handleFlodarCanaisModal, handleFlodarCanaisSelect };