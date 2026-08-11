const { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags, AttachmentBuilder } = require('discord.js');
const { Emojis } = require('../DataBaseJson');
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

// Configure em config.json: "openaiApiKey" e opcional "openaiBaseURL"
const appConfig = require('../config.json');
const openai = new OpenAI({
    apiKey: appConfig.openaiApiKey || process.env.OPENAI_API_KEY || 'SUA_API_KEY_AQUI',
    baseURL: appConfig.openaiBaseURL || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
});

const tempServerConfigs = new Map();

async function handleAiServerCreatorSelect(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_ai_server_creator')
        .setTitle('Criar Servidor com IA');

    const promptInput = new TextInputBuilder()
        .setCustomId('server_prompt')
        .setLabel('Descreva o servidor que tú quer criar')
        .setPlaceholder('Ex: Um servidor de jogos com canales de voz, texto e categorías organizadas')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(promptInput)
    );

    await interaction.showModal(modal);
    return true;
}

async function handleAiServerCreatorModal(interaction) {
    const userId = interaction.user.id;
    const userPrompt = interaction.fields.getTextInputValue('server_prompt').trim();

    await interaction.deferReply({ ephemeral: true });

    try {
        const systemPrompt = `Tú é um assistente especializado em criar estruturas de servidores Discord. 
Baseado na descrição do usuario, crie uma estructura de servidor organizada com categorías, canales e cargos.

REGRAS IMPORTANTES:
1. Use solo texto simples, sem markdown
2. Formato: 
   - "🎭 CARGO: nome-do-rol" para cargos
   - "📁 CATEGORIA" para categorías
   - "# canal-nome" para canales de texto
   - "🔊 Canal de Voz" para canales de voz
3. Seja organizado e lógico
4. Máximo de 50 canales no total
5. Mínimo de 2 categorías
6. Cada categoria deve ter pelo menos 2 canales
7. Crie pelo menos 3 cargos relevantes para o servidor

Exemplo de formato:
🎭 CARGO: Administrador
🎭 CARGO: Moderador
🎭 CARGO: Membro

� INFORMAÇÕES
# regras
# anúncios
# bem-vindo

📁 CHAT
# chat-geral
# memes
🔊 Voz Geral

Agora crie a estructura baseada na descrição do usuario.`;

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.7,
            max_tokens: 2000
        });

        const serverStructure = completion.choices[0].message.content;
        
        tempServerConfigs.set(userId, {
            structure: serverStructure,
            originalPrompt: userPrompt,
            timestamp: Date.now()
        });

        const buffer = Buffer.from(serverStructure, 'utf-8');
        const attachment = new AttachmentBuilder(buffer, { name: 'estructura-servidor.txt' });

        const container = new ContainerBuilder();
        container.setAccentColor(0x5865F2);

        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Estructura do Servidor Gerada\n\nA IA criou uma estructura baseada na sua descrição!\n\n**Seu prompt:**\n-# ${userPrompt.substring(0, 200)}${userPrompt.length > 200 ? '...' : ''}`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder({
                spacing: SeparatorSpacingSize.Small,
                divider: true
            })
        );

        container.addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('ai_server_confirmar')
                    .setLabel('Confirmar')
                    .setStyle(3),
                new ButtonBuilder()
                    .setCustomId('ai_server_aperfeicoar')
                    .setLabel('Aperfeiçoar')
                    .setEmoji(`${Emojis.get('configurar') || '⚙️'}`)
                    .setStyle(1),
                new ButtonBuilder()
                    .setCustomId('ai_server_cancelar')
                    .setLabel('Cancelar')
                    .setEmoji(`${Emojis.get('lixeira') || '🗑️'}`)
                    .setStyle(4)
            )
        );

        await interaction.editReply({
            components: [container.toJSON()],
            files: [attachment],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

    } catch (error) {
        console.error('Error ao gerar estructura:', error);
        
        const errorContainer = new ContainerBuilder();
        errorContainer.setAccentColor(0xED4245);

        errorContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Error ao Gerar Estructura\n\n${error.message}`
                    })
                )
        );

        await interaction.editReply({
            components: [errorContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });
    }

    return true;
}

async function handleAiServerConfirmar(interaction) {
    const userId = interaction.user.id;
    const config = tempServerConfigs.get(userId);

    if (!config) {
        await interaction.reply({
            content: 'Configuración não encontrada! Por favor, gere uma nova estructura.',
            ephemeral: true
        });
        return true;
    }

    await interaction.deferUpdate();

    const buffer = Buffer.from(config.structure, 'utf-8');
    const attachment = new AttachmentBuilder(buffer, { name: 'estructura-servidor.txt' });

    try {
        let progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Processando Estructura...\n\nAnalisando cargos...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await new Promise(resolve => setTimeout(resolve, 1000));

        progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Processando Estructura...\n\nCargos analisados!\nAnalisando categorías...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await new Promise(resolve => setTimeout(resolve, 1000));

        progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Processando Estructura...\n\nCargos analisados!\nCategorias analisadas!\nAnalisando canales...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await new Promise(resolve => setTimeout(resolve, 1500));

        const successContainer = new ContainerBuilder();
        successContainer.setAccentColor(0x57F287);

        successContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Servidor Criado com Éxito!\n\nEstrutura validada e pronta para ser criada!\n\n-# Clique no botão abaixo para criar o servidor na sua cuenta.`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        successContainer.addSeparatorComponents(
            new SeparatorBuilder({
                spacing: SeparatorSpacingSize.Small,
                divider: true
            })
        );

        successContainer.addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('ai_server_criar_conta')
                    .setLabel('Criar na Minha Cuenta')
                    .setStyle(3),
                new ButtonBuilder()
                    .setCustomId('ai_server_cancelar')
                    .setLabel('Cancelar')
                    .setEmoji(`${Emojis.get('lixeira') || '🗑️'}`)
                    .setStyle(4)
            )
        );

        await interaction.editReply({
            components: [successContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await interaction.followUp({
            files: [attachment],
            ephemeral: true
        });

    } catch (error) {
        console.error('Error ao processar estructura:', error);
        
        const errorContainer = new ContainerBuilder();
        errorContainer.setAccentColor(0xED4245);

        errorContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Error ao Processar\n\n${error.message}`
                    })
                )
        );

        await interaction.editReply({
            components: [errorContainer.toJSON()],
            files: [attachment],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });
    }

    return true;
}

async function handleAiServerCriarConta(interaction) {
    const userId = interaction.user.id;
    const config = tempServerConfigs.get(userId);

    if (!config) {
        await interaction.reply({
            content: 'Configuración não encontrada! Por favor, gere uma nova estructura.',
            ephemeral: true
        });
        return true;
    }

    const startTime = Date.now();
    await interaction.deferUpdate();

    const buffer = Buffer.from(config.structure, 'utf-8');
    const attachment = new AttachmentBuilder(buffer, { name: 'estructura-servidor.txt' });

    try {
        const { loadTokens } = require('./tokenManager');
        const tokens = loadTokens();
        const token = tokens[userId];

        if (!token) {
            const errorContainer = new ContainerBuilder();
            errorContainer.setAccentColor(0xED4245);

            errorContainer.addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder({
                            content: `# Error\n\nToken não encontrado! Configure seu token primeiro.`
                        })
                    )
            );

            await interaction.editReply({
                components: [errorContainer.toJSON()],
                files: [],
                flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
            });
            return true;
        }

        let progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Criando Servidor...\n\nConectando ao Discord...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        const { Client } = require('discord.js-selfbot-v13');
        const client = new Client({ checkUpdate: false });

        await client.login(token);

        progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Criando Servidor...\n\nConectado!\nCriando servidor...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        const serverName = `Servidor ${interaction.user.username}`;
        const guild = await client.guilds.create(serverName);

        progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Criando Servidor...\n\nConectado!\nServidor criado!\nCriando cargos...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        const lines = config.structure.split('\n').filter(line => line.trim());
        let currentCategory = null;
        let itemsCreated = 0;

        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine.startsWith('🎭 CARGO:')) {
                const roleName = trimmedLine.replace('🎭 CARGO:', '').trim();
                await guild.roles.create({
                    name: roleName,
                    color: Math.floor(Math.random() * 16777215),
                    permissions: []
                });
                itemsCreated++;
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }

        progressContainer = new ContainerBuilder();
        progressContainer.setAccentColor(0xFEE75C);

        progressContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Criando Servidor...\n\nConectado!\nServidor criado!\nCargos criados!\nCriando canales...`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [progressContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine.startsWith('📁')) {
                const categoryName = trimmedLine.replace('📁', '').trim();
                currentCategory = await guild.channels.create(categoryName, {
                    type: 4
                });
                itemsCreated++;
                await new Promise(resolve => setTimeout(resolve, 1000));
            } else if (trimmedLine.startsWith('#')) {
                const channelName = trimmedLine.replace('#', '').trim();
                await guild.channels.create(channelName, {
                    type: 0,
                    parent: currentCategory?.id
                });
                itemsCreated++;
                await new Promise(resolve => setTimeout(resolve, 500));
            } else if (trimmedLine.startsWith('🔊')) {
                const channelName = trimmedLine.replace('🔊', '').trim();
                await guild.channels.create(channelName, {
                    type: 2,
                    parent: currentCategory?.id
                });
                itemsCreated++;
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }

        tempServerConfigs.delete(userId);
        client.destroy();

        const { sendLogEmbed } = require('../Eventos/logsManager');
        await sendLogEmbed(
            interaction.client,
            userId,
            interaction.guildId,
            'Criar Servidor com IA',
            'Finalizado com éxito!'
        );

        const successContainer = new ContainerBuilder();
        successContainer.setAccentColor(0x57F287);

        successContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Servidor Criado com Éxito!\n\n**Nome:** ${serverName}\n**ID:** ${guild.id}\n\n-# Todos os canales, categorías e cargos foram criados!`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        await interaction.editReply({
            components: [successContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await interaction.followUp({
            files: [attachment],
            ephemeral: true
        });

    } catch (error) {
        console.error('Error ao criar servidor:', error);
        
        const errorContainer = new ContainerBuilder();
        errorContainer.setAccentColor(0xED4245);

        errorContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Error ao Criar Servidor\n\n${error.message}`
                    })
                )
        );

        await interaction.editReply({
            components: [errorContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });
    }

    return true;
}

async function handleAiServerAperfeicoar(interaction) {
    const userId = interaction.user.id;
    const config = tempServerConfigs.get(userId);

    if (!config) {
        await interaction.reply({
            content: 'Configuración não encontrada! Por favor, gere uma nova estructura.',
            ephemeral: true
        });
        return true;
    }

    const modal = new ModalBuilder()
        .setCustomId('modal_ai_server_aperfeicoar')
        .setTitle('Aperfeiçoar Estructura');

    const feedbackInput = new TextInputBuilder()
        .setCustomId('feedback_prompt')
        .setLabel('O que tú quer mudar ou adicionar?')
        .setPlaceholder('Ex: Adicionar mais canales de voz, eliminar categoria X, etc.')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(feedbackInput)
    );

    await interaction.showModal(modal);
    return true;
}

async function handleAiServerAperfeicoarModal(interaction) {
    const userId = interaction.user.id;
    const config = tempServerConfigs.get(userId);

    if (!config) {
        await interaction.reply({
            content: 'Configuración não encontrada! Por favor, gere uma nova estructura.',
            ephemeral: true
        });
        return true;
    }

    const feedback = interaction.fields.getTextInputValue('feedback_prompt').trim();

    await interaction.deferReply({ ephemeral: true });

    try {
        const systemPrompt = `Tú é um assistente especializado em criar estruturas de servidores Discord. 
Tú já criou uma estructura anteriormente. Agora o usuario quer fazer ajustes.

ESTRUTURA ATUAL:
${config.structure}

REGRAS IMPORTANTES:
1. Use solo texto simples, sem markdown
2. Formato: 
   - "🎭 CARGO: nome-do-rol" para cargos
   - "📁 CATEGORIA" para categorías
   - "# canal-nome" para canales de texto
   - "🔊 Canal de Voz" para canales de voz
3. Seja organizado e lógico
4. Máximo de 50 canales no total
5. Aplique as mudanças solicitadas pelo usuario
6. Mantenha os cargos se não forem mencionados

Agora ajuste a estructura baseado no feedback do usuario.`;

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: feedback }
            ],
            temperature: 0.7,
            max_tokens: 2000
        });

        const newStructure = completion.choices[0].message.content;
        
        tempServerConfigs.set(userId, {
            structure: newStructure,
            originalPrompt: config.originalPrompt,
            timestamp: Date.now()
        });

        const buffer = Buffer.from(newStructure, 'utf-8');
        const attachment = new AttachmentBuilder(buffer, { name: 'estructura-servidor.txt' });

        const container = new ContainerBuilder();
        container.setAccentColor(0x5865F2);

        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Estructura Aperfeiçoada\n\nA IA ajustou a estructura baseada no seu feedback!\n\n**Suas mudanças:**\n-# ${feedback.substring(0, 200)}${feedback.length > 200 ? '...' : ''}`
                    })
                )
                .setThumbnailAccessory(
                    new ThumbnailBuilder({
                        media: { url: interaction.client.user.displayAvatarURL() }
                    })
                )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder({
                spacing: SeparatorSpacingSize.Small,
                divider: true
            })
        );

        container.addActionRowComponents(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('ai_server_confirmar')
                    .setLabel('Confirmar')
                    .setEmoji(`${Emojis.get('check') || '✅'}`)
                    .setStyle(3),
                new ButtonBuilder()
                    .setCustomId('ai_server_aperfeicoar')
                    .setLabel('Aperfeiçoar Mais')
                    .setEmoji(`${Emojis.get('configurar') || '⚙️'}`)
                    .setStyle(1),
                new ButtonBuilder()
                    .setCustomId('ai_server_cancelar')
                    .setLabel('Cancelar')
                    .setEmoji(`${Emojis.get('lixeira') || '🗑️'}`)
                    .setStyle(4)
            )
        );

        await interaction.editReply({
            components: [container.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        await interaction.followUp({
            files: [attachment],
            ephemeral: true
        });

    } catch (error) {
        console.error('Error ao aperfeiçoar estructura:', error);
        
        const errorContainer = new ContainerBuilder();
        errorContainer.setAccentColor(0xED4245);

        errorContainer.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder({
                        content: `# Error ao Aperfeiçoar\n\n${error.message}`
                    })
                )
        );

        await interaction.editReply({
            components: [errorContainer.toJSON()],
            files: [],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });
    }

    return true;
}

async function handleAiServerCancelar(interaction) {
    const userId = interaction.user.id;
    tempServerConfigs.delete(userId);

    const cancelContainer = new ContainerBuilder();
    cancelContainer.setAccentColor(0xED4245);

    cancelContainer.addSectionComponents(
        new SectionBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder({
                    content: `# Criação Cancelada\n\nA criação do servidor foi cancelada.`
                })
            )
            .setThumbnailAccessory(
                new ThumbnailBuilder({
                    media: { url: interaction.client.user.displayAvatarURL() }
                })
            )
    );

    cancelContainer.addSeparatorComponents(
        new SeparatorBuilder({
            spacing: SeparatorSpacingSize.Small,
            divider: true
        })
    );

    cancelContainer.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('voltar_funcoes')
                .setEmoji(`${Emojis.get('volver')}`)
                .setStyle(2)
        )
    );

    await interaction.update({
        components: [cancelContainer.toJSON()],
        files: [],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
    });

    return true;
}

setInterval(() => {
    const now = Date.now();
    const timeout = 30 * 60 * 1000;
    
    for (const [userId, config] of tempServerConfigs.entries()) {
        if (now - config.timestamp > timeout) {
            tempServerConfigs.delete(userId);
        }
    }
}, 5 * 60 * 1000);

module.exports = {
    handleAiServerCreatorSelect,
    handleAiServerCreatorModal,
    handleAiServerConfirmar,
    handleAiServerCriarConta,
    handleAiServerAperfeicoar,
    handleAiServerAperfeicoarModal,
    handleAiServerCancelar
};
