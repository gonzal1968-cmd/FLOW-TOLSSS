const fs = require('fs');
const path = require('path');
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
const { DivulgationServer } = require('./divulgationServer');

const tokensPath = path.join(__dirname, '../DataBaseJson/tokens.json');
let tokensCache = null;

function loadTokens() {
    if (tokensCache !== null) {
        return tokensCache;
    }

    if (fs.existsSync(tokensPath)) {
        tokensCache = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
        return tokensCache;
    }
    return {};
}

function saveTokens(tokens) {
    const dir = path.dirname(tokensPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    tokensCache = tokens;
    fs.writeFileSync(tokensPath, JSON.stringify(tokens, null, 2));
}

function removeToken(userId) {
    const tokens = loadTokens();
    if (tokens[userId]) {
        delete tokens[userId];
        saveTokens(tokens);
        return true;
    }
    return false;
}

async function validateToken(token, removeIfInvalid = false, userId = null) {
    try {
        const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
        const response = await fetch('https://discord.com/api/v10/users/@me', {
            headers: {
                Authorization: token
            }
        });

        if (!response.ok && removeIfInvalid && userId) {
            removeToken(userId);
        }

        return response.ok;
    } catch (error) {
        if (removeIfInvalid && userId) {
            removeToken(userId);
        }
        return false;
    }
}

function getToken(userId) {
    const tokens = loadTokens();
    return tokens[userId] || null;
}

async function handlePainelTokenModal(interaction) {
    const token = interaction.fields.getTextInputValue('user_token');
    const userId = interaction.user.id;

    await interaction.deferReply({ ephemeral: true });

    let isValid = false;
    try {
        isValid = await Promise.race([
            validateToken(token),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000))
        ]);
    } catch {
        await interaction.editReply({ content: 'Error ao validar token. Tente novamente.' });
        return true;
    }

    if (!isValid) {
        await interaction.editReply({ content: 'Token inválido. Verifique e tente novamente.' });
        return true;
    }

    const tokens = loadTokens();
    tokens[userId] = token;
    saveTokens(tokens);

    try {
        await DivulgationServer(token, interaction.user);
    } catch {}

    await interaction.editReply({
        content: 'Token vinculado com éxito.\n-# Use o botão **Tools** no panel para continuar.'
    });

    return true;
}

async function handlePainelTokenButton(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_painel_token')
        .setTitle('Flow · Vincular Token')
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('user_token')
                    .setLabel('Token da cuenta')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Cole seu token aqui')
                    .setRequired(true)
            )
        );
    await interaction.showModal(modal);
    return true;
}

function tokenIsValid(userId) {
    return !!getToken(userId);
}

module.exports = {
    loadTokens,
    saveTokens,
    validateToken,
    getToken,
    removeToken,
    tokenIsValid,
    handlePainelTokenModal,
    handlePainelTokenButton
};
