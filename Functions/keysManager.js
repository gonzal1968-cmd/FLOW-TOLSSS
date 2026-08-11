const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const keysPath = path.join(__dirname, '../DataBaseJson/KeysTools.json');
const planosPath = path.join(__dirname, '../DataBaseJson/Planos.json');
const historyPath = path.join(__dirname, '../DataBaseJson/KeysHistory.json');

// ─── I/O ─────────────────────────────────────────────────────────────────────

function ensureFile(filePath, fallback) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
        return structuredClone(fallback);
    }
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return structuredClone(fallback);
    }
}

function loadKeys() {
    const data = ensureFile(keysPath, { keys: [], version: 2 });
    if (!Array.isArray(data.keys)) data.keys = [];
    data.version = 2;
    return migrateKeys(data);
}

function saveKeys(data) {
    if (!data.keys) data.keys = [];
    data.version = 2;
    fs.writeFileSync(keysPath, JSON.stringify(data, null, 2));
}

function loadPlanos() {
    const data = ensureFile(planosPath, { planos: [], version: 2 });
    if (!Array.isArray(data.planos)) data.planos = [];
    return migratePlanos(data);
}

function savePlanos(data) {
    if (!data.planos) data.planos = [];
    data.version = 2;
    fs.writeFileSync(planosPath, JSON.stringify(data, null, 2));
}

function loadHistory() {
    let data = ensureFile(historyPath, { events: [] });
    if (!data || !Array.isArray(data.events)) {
        data = { events: [] };
    }
    return data;
}

function saveHistory(data) {
    if (!data.events) data.events = [];
    // mantém últimos 2000 eventos
    if (data.events.length > 2000) data.events = data.events.slice(-2000);
    fs.writeFileSync(historyPath, JSON.stringify(data, null, 2));
}

function logEvent(type, payload = {}) {
    const hist = loadHistory();
    hist.events.push({
        id: crypto.randomBytes(6).toString('hex'),
        type,
        at: Date.now(),
        ...payload
    });
    saveHistory(hist);
}

// ─── Migração v1 → v2 ────────────────────────────────────────────────────────

function migrateKeys(data) {
    data.keys = data.keys.map(k => {
        if (k.code && k.id) return k;
        // formato antigo: { key, cargoId, duracao, criadaEm }
        const durationMs = parseDuracao(k.duracao || k.durationLabel || '30d');
        return {
            id: k.id || crypto.randomBytes(8).toString('hex'),
            code: k.code || k.key,
            type: k.type || detectType(k.duracao || 'custom'),
            durationMs: k.durationMs ?? durationMs,
            durationLabel: k.durationLabel || k.duracao || formatDuracao(durationMs),
            roleId: k.roleId || k.cargoId || null,
            maxUses: k.maxUses ?? 1,
            uses: k.uses ?? 0,
            status: k.status || 'active',
            createdAt: k.createdAt || k.criadaEm || Date.now(),
            createdBy: k.createdBy || null,
            expiresAt: k.expiresAt ?? null,
            note: k.note || '',
            batchId: k.batchId || null,
            redeemedBy: k.redeemedBy || []
        };
    });
    return data;
}

function migratePlanos(data) {
    data.planos = data.planos.map(p => {
        if (p.startedAt && p.expiresAt !== undefined && p.roleId) {
            return {
                ...p,
                roleId: p.roleId || p.cargoId,
                startedAt: p.startedAt || p.iniciadoEm,
                expiresAt: p.expiresAt ?? p.expiraEm,
                active: p.active !== false && (p.expiresAt ?? p.expiraEm) > Date.now(),
                keysRedeemed: p.keysRedeemed || [],
                history: p.history || [],
                planType: p.planType || 'custom',
                totalMsGranted: p.totalMsGranted || Math.max(0, (p.expiresAt || p.expiraEm || 0) - (p.startedAt || p.iniciadoEm || Date.now()))
            };
        }
        return {
            userId: p.userId,
            roleId: p.cargoId || p.roleId,
            planType: p.planType || 'custom',
            startedAt: p.iniciadoEm || p.startedAt || Date.now(),
            expiresAt: p.expiraEm || p.expiresAt,
            totalMsGranted: p.totalMsGranted || 0,
            keysRedeemed: p.keysRedeemed || [],
            history: p.history || [],
            active: (p.expiraEm || p.expiresAt || 0) > Date.now(),
            // compat
            cargoId: p.cargoId || p.roleId,
            duracao: p.duracao,
            iniciadoEm: p.iniciadoEm || p.startedAt,
            expiraEm: p.expiraEm || p.expiresAt
        };
    });
    return data;
}

// ─── Duración ─────────────────────────────────────────────────────────────────

function parseDuracao(duracao) {
    if (typeof duracao === 'number' && Number.isFinite(duracao)) return duracao;
    if (!duracao || typeof duracao !== 'string') return 0;

    const lower = duracao.toLowerCase().trim();
    if (['lifetime', 'vitalicio', 'vitalicio', 'perm', 'permanent'].includes(lower)) {
        return 100 * 365.25 * 24 * 3600 * 1000; // ~100 anos
    }

    const regex = /(\d+)\s*(d|h|m|w|mo|y)/gi;
    let totalMs = 0;
    let match;
    while ((match = regex.exec(duracao)) !== null) {
        const value = parseInt(match[1], 10);
        const unit = match[2].toLowerCase();
        if (unit === 'y') totalMs += value * 365.25 * 86400000;
        else if (unit === 'mo') totalMs += value * 30 * 86400000;
        else if (unit === 'w') totalMs += value * 7 * 86400000;
        else if (unit === 'd') totalMs += value * 86400000;
        else if (unit === 'h') totalMs += value * 3600000;
        else if (unit === 'm') totalMs += value * 60000;
    }
    return totalMs;
}

function formatDuracao(ms) {
    if (!ms || ms <= 0) return '0m';
    // vitalicio approx
    if (ms >= 50 * 365.25 * 86400000) return 'vitalicio';

    const dias = Math.floor(ms / 86400000);
    const horas = Math.floor((ms % 86400000) / 3600000);
    const minutos = Math.floor((ms % 3600000) / 60000);
    const partes = [];
    if (dias > 0) partes.push(`${dias}d`);
    if (horas > 0) partes.push(`${horas}h`);
    if (minutos > 0) partes.push(`${minutos}m`);
    return partes.join(' ') || '0m';
}

function detectType(duracao) {
    const ms = parseDuracao(duracao);
    if (ms >= 50 * 365.25 * 86400000) return 'vitalicio';
    if (ms >= 25 * 86400000 && ms <= 35 * 86400000) return 'mensal';
    if (ms >= 6 * 86400000 && ms <= 8 * 86400000) return 'semanal';
    if (ms >= 20 * 3600000 && ms <= 28 * 3600000) return 'diario';
    return 'custom';
}

// ─── Geração de código ───────────────────────────────────────────────────────

function generateKeyCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const part = () => {
        let s = '';
        for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
        return s;
    };
    return `FLOW-${part()}-${part()}-${part()}`;
}

// ─── CRUD Keys ───────────────────────────────────────────────────────────────

/**
 * Gera keys em lote.
 * @param {object} opts
 * @param {number} opts.cantidad
 * @param {string} opts.roleId
 * @param {string} opts.duracao - ex: "7d", "30d", "1h", "vitalicio"
 * @param {string} opts.createdBy
 * @param {string} [opts.note]
 * @param {number} [opts.maxUses=1]
 * @param {number|null} [opts.keyTtlMs] - validade da key antes de canjear
 * @param {string} [opts.type]
 */
function createKeys(opts) {
    // compat antiga: createKeys(cantidad, cargoId, duracao)
    if (typeof opts === 'number') {
        opts = {
            cantidad: arguments[0],
            roleId: arguments[1],
            duracao: arguments[2],
            createdBy: null
        };
    }

    const cantidad = Math.min(Math.max(parseInt(opts.cantidad, 10) || 0, 1), 100);
    const roleId = opts.roleId;
    const duracao = opts.duracao || '30d';
    const durationMs = parseDuracao(duracao);
    if (!roleId) throw new Error('roleId obligatorio');
    if (durationMs <= 0) throw new Error('Duración inválida');

    const keysData = loadKeys();
    const batchId = `batch_${crypto.randomBytes(4).toString('hex')}`;
    const newKeys = [];
    const maxUses = Math.min(Math.max(parseInt(opts.maxUses, 10) || 1, 1), 50);
    const type = opts.type || detectType(duracao);
    const durationLabel = type === 'vitalicio' ? 'vitalicio' : formatDuracao(durationMs);
    const expiresAt = opts.keyTtlMs ? Date.now() + opts.keyTtlMs : null;

    for (let i = 0; i < cantidad; i++) {
        let code;
        do {
            code = generateKeyCode();
        } while (keysData.keys.some(k => k.code === code));

        const entry = {
            id: crypto.randomBytes(8).toString('hex'),
            code,
            type,
            durationMs,
            durationLabel,
            roleId,
            maxUses,
            uses: 0,
            status: 'active',
            createdAt: Date.now(),
            createdBy: opts.createdBy || null,
            expiresAt,
            note: opts.note || '',
            batchId,
            redeemedBy: []
        };
        keysData.keys.push(entry);
        newKeys.push(entry);
    }

    saveKeys(keysData);
    logEvent('keys_generated', {
        by: opts.createdBy,
        batchId,
        count: cantidad,
        durationLabel,
        roleId,
        maxUses
    });

    return { keys: newKeys, batchId, codes: newKeys.map(k => k.code) };
}

function getKeyByCode(code) {
    if (!code) return null;
    const normalized = String(code).trim().toUpperCase();
    return loadKeys().keys.find(k => k.code === normalized || k.code === code.trim()) || null;
}

function listKeys(filter = {}) {
    let keys = loadKeys().keys;
    if (filter.status) keys = keys.filter(k => k.status === filter.status);
    if (filter.batchId) keys = keys.filter(k => k.batchId === filter.batchId);
    if (filter.available) {
        keys = keys.filter(k =>
            k.status === 'active' &&
            k.uses < k.maxUses &&
            (!k.expiresAt || k.expiresAt > Date.now())
        );
    }
    return keys.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function revokeKey(code, by = null) {
    const keysData = loadKeys();
    const idx = keysData.keys.findIndex(k => k.code === code.trim() || k.code === code.trim().toUpperCase());
    if (idx === -1) return { success: false, message: 'Key no encontrada.' };

    const key = keysData.keys[idx];
    if (key.status === 'revoked') return { success: false, message: 'Key já estava revogada.' };

    key.status = 'revoked';
    key.revokedAt = Date.now();
    key.revokedBy = by;
    saveKeys(keysData);
    logEvent('key_revoked', { by, code: key.code, id: key.id });
    return { success: true, message: `Key \`${key.code}\` revogada.`, key };
}

function revokeBatch(batchId, by = null) {
    const keysData = loadKeys();
    let count = 0;
    for (const k of keysData.keys) {
        if (k.batchId === batchId && k.status === 'active') {
            k.status = 'revoked';
            k.revokedAt = Date.now();
            k.revokedBy = by;
            count++;
        }
    }
    saveKeys(keysData);
    logEvent('batch_revoked', { by, batchId, count });
    return { success: true, count };
}

/** Remove keys ativas ainda disponibles (não usadas) */
function purgeAvailableKeys() {
    const data = loadKeys();
    const remaining = [];
    let removed = 0;
    for (const k of data.keys) {
        if (k.status === 'active' && k.uses < k.maxUses) removed++;
        else remaining.push(k);
    }
    data.keys = remaining;
    saveKeys(data);
    logEvent('keys_purged', { count: removed });
    return removed;
}

const expirarKeys = purgeAvailableKeys;

const getKeysAtivas = () => listKeys({ available: true }).length;
const getPlanosAtivos = () => listActiveUsers().length;

// ─── Planos / Usuarios ───────────────────────────────────────────────────────

function listActiveUsers() {
    const now = Date.now();
    return loadPlanos().planos
        .filter(p => (p.expiresAt || p.expiraEm) > now)
        .map(normalizePlan)
        .sort((a, b) => a.expiresAt - b.expiresAt);
}

function listAllUsers() {
    return loadPlanos().planos.map(normalizePlan).sort((a, b) => (b.expiresAt || 0) - (a.expiresAt || 0));
}

function normalizePlan(p) {
    const expiresAt = p.expiresAt || p.expiraEm;
    const startedAt = p.startedAt || p.iniciadoEm;
    const roleId = p.roleId || p.cargoId;
    return {
        userId: p.userId,
        roleId,
        planType: p.planType || 'custom',
        startedAt,
        expiresAt,
        remainingMs: Math.max(0, expiresAt - Date.now()),
        remainingLabel: formatDuracao(Math.max(0, expiresAt - Date.now())),
        active: expiresAt > Date.now(),
        keysRedeemed: p.keysRedeemed || [],
        history: p.history || [],
        totalMsGranted: p.totalMsGranted || 0,
        // compat
        cargoId: roleId,
        duracao: p.duracao || formatDuracao(Math.max(0, expiresAt - Date.now())),
        iniciadoEm: startedAt,
        expiraEm: expiresAt
    };
}

function getUserPlan(userId) {
    const planos = loadPlanos().planos;
    const p = planos.find(x => x.userId === userId && (x.expiresAt || x.expiraEm) > Date.now());
    return p ? normalizePlan(p) : null;
}

function userHasActivePlan(userId) {
    return !!getUserPlan(userId);
}

function extendUserPlan(userId, durationInput, by = null) {
    const ms = parseDuracao(durationInput);
    if (ms <= 0) return { success: false, message: 'Duración inválida.' };

    const data = loadPlanos();
    let plan = data.planos.find(p => p.userId === userId);

    if (plan && (plan.expiresAt || plan.expiraEm) > Date.now()) {
        const base = Math.max(plan.expiresAt || plan.expiraEm, Date.now());
        plan.expiresAt = base + ms;
        plan.expiraEm = plan.expiresAt;
        plan.totalMsGranted = (plan.totalMsGranted || 0) + ms;
        plan.history = plan.history || [];
        plan.history.push({ action: 'extend', by, at: Date.now(), ms, label: formatDuracao(ms) });
        plan.duracao = formatDuracao(plan.expiresAt - Date.now());
        plan.active = true;
    } else {
        const entry = {
            userId,
            roleId: plan?.roleId || plan?.cargoId || null,
            cargoId: plan?.roleId || plan?.cargoId || null,
            planType: 'custom',
            startedAt: Date.now(),
            iniciadoEm: Date.now(),
            expiresAt: Date.now() + ms,
            expiraEm: Date.now() + ms,
            totalMsGranted: ms,
            keysRedeemed: plan?.keysRedeemed || [],
            history: [{ action: 'grant', by, at: Date.now(), ms, label: formatDuracao(ms) }],
            active: true,
            duracao: formatDuracao(ms)
        };
        if (plan) {
            Object.assign(plan, entry);
        } else {
            data.planos.push(entry);
        }
    }

    savePlanos(data);
    logEvent('plan_extended', { by, userId, ms, label: formatDuracao(ms) });
    return { success: true, message: `Plan de <@${userId}> estendido em **${formatDuracao(ms)}**.`, plan: getUserPlan(userId) };
}

function removeUserPlan(userId, by = null, client = null) {
    const data = loadPlanos();
    const idx = data.planos.findIndex(p => p.userId === userId);
    if (idx === -1) return { success: false, message: 'Usuario sem plan registrado.' };

    const plan = data.planos[idx];
    data.planos.splice(idx, 1);
    savePlanos(data);
    logEvent('plan_removed', { by, userId });

    // async role/stop — fire and forget if client
    if (client) {
        pararTodasExecucoes(userId).catch(() => {});
        removeRoleFromUser(client, userId, plan.roleId || plan.cargoId).catch(() => {});
    }

    return { success: true, message: `Plan de <@${userId}> removido.`, plan: normalizePlan(plan) };
}

async function removeRoleFromUser(client, userId, roleId) {
    if (!roleId) return;
    for (const guild of client.guilds.cache.values()) {
        try {
            const member = await guild.members.fetch(userId);
            if (member?.roles.cache.has(roleId)) await member.roles.remove(roleId);
        } catch {}
    }
}

// ─── Canje ─────────────────────────────────────────────────────────────────

async function resgatarKey(keyString, userId, client) {
    const code = String(keyString || '').trim().toUpperCase();
    const keysData = loadKeys();
    const keyIndex = keysData.keys.findIndex(k => k.code === code || k.code === keyString.trim());

    if (keyIndex === -1) {
        return { success: false, message: 'Key inválida ou inexistente.' };
    }

    const key = keysData.keys[keyIndex];

    if (key.status === 'revoked') {
        return { success: false, message: 'Esta key foi revogada pelo administrador.' };
    }
    if (key.status === 'exhausted' || key.uses >= key.maxUses) {
        return { success: false, message: 'Esta key já atingiu o limite de usos.' };
    }
    if (key.expiresAt && key.expiresAt < Date.now()) {
        key.status = 'expired';
        saveKeys(keysData);
        return { success: false, message: 'Esta key expirou e não pode mais ser canjeada.' };
    }

    // anti-abuse: mesmo user já usou esta key
    if (key.redeemedBy?.some(r => r.userId === userId)) {
        return { success: false, message: 'Tú já resgatou esta key.' };
    }

    const planosData = loadPlanos();
    let plan = planosData.planos.find(p => p.userId === userId);
    const addMs = key.durationMs || parseDuracao(key.durationLabel);
    const label = key.durationLabel || formatDuracao(addMs);

    if (plan && (plan.expiresAt || plan.expiraEm) > Date.now()) {
        const base = Math.max(plan.expiresAt || plan.expiraEm, Date.now());
        plan.expiresAt = base + addMs;
        plan.expiraEm = plan.expiresAt;
        plan.totalMsGranted = (plan.totalMsGranted || 0) + addMs;
        plan.roleId = key.roleId || plan.roleId || plan.cargoId;
        plan.cargoId = plan.roleId;
        plan.planType = key.type || plan.planType;
        plan.keysRedeemed = plan.keysRedeemed || [];
        plan.keysRedeemed.push(key.code);
        plan.history = plan.history || [];
        plan.history.push({ action: 'redeem', key: key.code, at: Date.now(), ms: addMs, label });
        plan.duracao = formatDuracao(plan.expiresAt - Date.now());
        plan.active = true;
    } else {
        const entry = {
            userId,
            roleId: key.roleId,
            cargoId: key.roleId,
            planType: key.type || 'custom',
            startedAt: Date.now(),
            iniciadoEm: Date.now(),
            expiresAt: Date.now() + addMs,
            expiraEm: Date.now() + addMs,
            totalMsGranted: addMs,
            keysRedeemed: [key.code],
            history: [{ action: 'redeem', key: key.code, at: Date.now(), ms: addMs, label }],
            active: true,
            duracao: label
        };
        if (plan) Object.assign(plan, entry);
        else planosData.planos.push(entry);
        plan = planosData.planos.find(p => p.userId === userId);
    }

    key.uses = (key.uses || 0) + 1;
    key.redeemedBy = key.redeemedBy || [];
    key.redeemedBy.push({ userId, at: Date.now() });
    if (key.uses >= key.maxUses) key.status = 'exhausted';

    saveKeys(keysData);
    savePlanos(planosData);
    logEvent('key_redeemed', { userId, code: key.code, type: key.type, label });

    if (client && key.roleId) {
        for (const guild of client.guilds.cache.values()) {
            try {
                const member = await guild.members.fetch(userId);
                if (member && !member.roles.cache.has(key.roleId)) {
                    await member.roles.add(key.roleId);
                }
            } catch {}
        }
    }

    try {
        const { sendKeyRedemptionLog } = require('../Eventos/logsManager');
        await sendKeyRedemptionLog(client, userId, key.code, label);
    } catch {}

    const remaining = formatDuracao((plan.expiresAt || plan.expiraEm) - Date.now());
    return {
        success: true,
        message: 'Key canjeada con éxito en **Flow Tools**.',
        duracao: remaining,
        planType: key.type,
        keyCode: key.code
    };
}

// ─── Stats ───────────────────────────────────────────────────────────────────

function getStats() {
    const keys = loadKeys().keys;
    const planos = listAllUsers();
    const now = Date.now();
    return {
        keysTotal: keys.length,
        keysAvailable: keys.filter(k => k.status === 'active' && k.uses < k.maxUses && (!k.expiresAt || k.expiresAt > now)).length,
        keysRedeemed: keys.filter(k => k.uses > 0).length,
        keysRevoked: keys.filter(k => k.status === 'revoked').length,
        keysExhausted: keys.filter(k => k.status === 'exhausted').length,
        usersActive: planos.filter(p => p.active).length,
        usersExpired: planos.filter(p => !p.active).length,
        recentEvents: loadHistory().events.slice(-15).reverse()
    };
}

// ─── Expiração de planos ─────────────────────────────────────────────────────

async function pararTodasExecucoes(userId) {
    const stops = [
        ['./channelFlooder', 'stopChannelFlooder'],
        ['./statusRotator', 'pararAlternancia'],
        ['./voiceFarmer', 'disconnectFromCall'],
        ['./divulgationSystem', 'pararDivulgacao'],
        ['./dmCleaner', 'stopDMCleaner'],
        ['./dmCloser', 'stopDMCloser'],
        ['./friendRemover', 'stopFriendRemover'],
        ['./serverLeaver', 'stopServerLeaver'],
        ['./groupLeaver', 'stopGroupLeaver'],
        ['./messageExtractor', 'stopMessageExtractor'],
        ['./serverCloner', 'stopServerCloner'],
        ['./oauthRemover', 'stopOAuthRemover'],
        ['./richPresenceManager', 'stopRichPresence'],
        ['./autoBumpManager', 'stopAutoBump']
    ];
    for (const [mod, fn] of stops) {
        try {
            const m = require(mod);
            await m[fn](userId);
        } catch {}
    }
}

async function verificarPlanosExpirados(client) {
    const planosData = loadPlanos();
    const now = Date.now();
    const expirados = [];
    const { sendExpiredPlanLog } = require('../Eventos/logsManager');
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder } = require('discord.js');

    for (const plan of planosData.planos) {
        const exp = plan.expiresAt || plan.expiraEm;
        if (exp > now) continue;
        expirados.push(plan);
        await pararTodasExecucoes(plan.userId);

        let roleRemoved = false;
        let dmSent = false;
        const roleId = plan.roleId || plan.cargoId;

        for (const guild of client.guilds.cache.values()) {
            try {
                const member = await guild.members.fetch(plan.userId);
                if (member?.roles.cache.has(roleId)) {
                    await member.roles.remove(roleId);
                    roleRemoved = true;
                }
            } catch {}
        }

        try {
            const user = await client.users.fetch(plan.userId);
            if (user) {
                const embed = new EmbedBuilder()
                    .setTitle('Flow Tools · plan expirado')
                    .setDescription(`Olá <@${plan.userId}>, seu plan no **Flow Tools** expirou.\nResgate uma nova key para volver.`)
                    .setColor(0x0b0b0b)
                    .setTimestamp();
                await user.send({ embeds: [embed] });
                dmSent = true;
            }
        } catch {}

        try {
            await sendExpiredPlanLog(client, plan.userId, dmSent, roleRemoved);
        } catch {}
        logEvent('plan_expired', { userId: plan.userId });
    }

    planosData.planos = planosData.planos.filter(p => (p.expiresAt || p.expiraEm) > now);
    savePlanos(planosData);
    return expirados.length;
}

async function restaurarPlanosAposReinicio(client) {
    return verificarPlanosExpirados(client);
}

// ─── UI legada (panel admin keys) ───────────────────────────────────────────

function createKeysPanel(interaction) {
    const { createAdminKeysPanel } = require('./adminSystem');
    return createAdminKeysPanel(interaction);
}

module.exports = {
    // core
    createKeys,
    expirarKeys: purgeAvailableKeys,
    purgeAvailableKeys,
    getKeysAtivas,
    getPlanosAtivos,
    resgatarKey,
    verificarPlanosExpirados,
    createKeysPanel,
    userHasActivePlan,
    restaurarPlanosAposReinicio,
    loadPlanos,
    loadKeys,
    // new API
    parseDuracao,
    formatDuracao,
    generateKeyCode,
    getKeyByCode,
    listKeys,
    revokeKey,
    revokeBatch,
    listActiveUsers,
    listAllUsers,
    getUserPlan,
    extendUserPlan,
    removeUserPlan,
    getStats,
    logEvent,
    loadHistory,
    normalizePlan
};
