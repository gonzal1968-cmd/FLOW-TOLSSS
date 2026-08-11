const path = require('path');
const {
    AttachmentBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    ActionRowBuilder,
    ButtonBuilder,
    MessageFlags
} = require('discord.js');
const { Emojis } = require('../DataBaseJson');

const BRAND = 'Flow Tools';
/** Tema obscuro Flow */
const ACCENT = 0x0b0b0b;
const BANNER_NAME = 'banner.jpg';
const BANNER_PATH = path.join(__dirname, '..', 'assets', 'banner.jpg');

/** Cores oficiales dos botões (Discord) */
const BTN = {
    BLUE: 1,   // Primary
    GRAY: 2,   // Secondary
    GREEN: 3,  // Success
    RED: 4,    // só quando for destrutivo crítico
    LINK: 5
};

function getBannerFile() {
    return new AttachmentBuilder(BANNER_PATH, { name: BANNER_NAME });
}

function emojiOr(name, fallback) {
    try {
        const e = Emojis.get(name);
        if (e && typeof e === 'string' && e.length > 0 && !e.includes('undefined')) return e;
    } catch {}
    return fallback;
}

function createBaseContainer() {
    const container = new ContainerBuilder();
    container.setAccentColor(ACCENT);
    container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
            new MediaGalleryItemBuilder().setURL(`attachment://${BANNER_NAME}`)
        )
    );
    return container;
}

function addTitle(container, title, subtitle = null) {
    let content = `# ${title}`;
    if (subtitle) content += `\n${subtitle}`;
    container.addTextDisplayComponents(new TextDisplayBuilder({ content }));
    return container;
}

function addDivider(container) {
    container.addSeparatorComponents(
        new SeparatorBuilder({
            spacing: SeparatorSpacingSize.Small,
            divider: true
        })
    );
    return container;
}

function addText(container, content) {
    container.addTextDisplayComponents(new TextDisplayBuilder({ content }));
    return container;
}

function navButton(customId, label, options = {}) {
    const btn = new ButtonBuilder()
        .setCustomId(customId)
        .setLabel(label)
        .setStyle(options.style ?? BTN.GRAY);

    if (options.emoji) btn.setEmoji(options.emoji);
    if (options.disabled) btn.setDisabled(true);
    return btn;
}

function backRow(customId, label = 'Volver') {
    return new ActionRowBuilder().addComponents(
        navButton(customId, label, {
            emoji: emojiOr('volver', '◀'),
            style: BTN.GRAY
        })
    );
}

/** Payload para mensaje PÚBLICA (sem ephemeral) */
function publicPanelPayload(container, extraRows = []) {
    const components = [container.toJSON(), ...extraRows];
    return {
        components,
        files: [getBannerFile()],
        flags: [MessageFlags.IsComponentsV2]
    };
}

/** Payload para UI privada (só quem clicou) */
function privatePanelPayload(container, extraRows = []) {
    const components = [container.toJSON(), ...extraRows];
    return {
        components,
        files: [getBannerFile()],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
    };
}

// alias antigo
const panelReply = privatePanelPayload;

module.exports = {
    BRAND,
    ACCENT,
    BTN,
    BANNER_NAME,
    BANNER_PATH,
    getBannerFile,
    emojiOr,
    createBaseContainer,
    addTitle,
    addDivider,
    addText,
    navButton,
    backRow,
    publicPanelPayload,
    privatePanelPayload,
    panelReply,
    MessageFlags
};
