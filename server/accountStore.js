/**
 * Zero-dependency local JSON Account Store for Multiplayer Adventure Game.
 * Uses Node.js built-in crypto.scryptSync + random salt + crypto.timingSafeEqual.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ACCOUNTS_FILE = path.join(__dirname, 'accounts.json');
const USERNAME_REGEX = /^[a-zA-Z0-9 _-]{2,20}$/;
const SCRYPT_KEYLEN = 64;

let accountsCache = null;

function cloneValue(value) {
    if (value === null || value === undefined) return null;
    try {
        return JSON.parse(JSON.stringify(value));
    } catch (_err) {
        return null;
    }
}

function loadAccounts() {
    if (accountsCache !== null) {
        return accountsCache;
    }
    try {
        if (fs.existsSync(ACCOUNTS_FILE)) {
            const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                accountsCache = parsed;
                return accountsCache;
            }
        }
    } catch (err) {
        console.error('[AccountStore] Failed to load accounts.json, initializing empty store:', err.message);
    }
    accountsCache = Object.create(null);
    return accountsCache;
}

function persistAccounts() {
    const db = loadAccounts();
    const payload = JSON.stringify(db, null, 2);
    const tmpFile = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
    try {
        fs.writeFileSync(tmpFile, payload, 'utf8');
        try {
            fs.renameSync(tmpFile, ACCOUNTS_FILE);
        } catch (_renameErr) {
            // Windows file-lock fallback
            fs.writeFileSync(ACCOUNTS_FILE, payload, 'utf8');
            if (fs.existsSync(tmpFile)) {
                try { fs.unlinkSync(tmpFile); } catch (_e) { /* ignore */ }
            }
        }
        return true;
    } catch (err) {
        console.error('[AccountStore] Failed to persist accounts.json:', err.message);
        if (fs.existsSync(tmpFile)) {
            try { fs.unlinkSync(tmpFile); } catch (_e) { /* ignore */ }
        }
        return false;
    }
}

function normalizeUsername(username) {
    if (typeof username !== 'string') return '';
    return username.trim().replace(/\s+/g, ' ');
}

function hashPassword(password, salt) {
    return crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
}

function verifyPassword(password, salt, storedHashHex) {
    if (typeof password !== 'string' || typeof salt !== 'string' || typeof storedHashHex !== 'string') {
        return false;
    }
    try {
        const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
        const stored = Buffer.from(storedHashHex, 'hex');
        if (derived.length !== stored.length) return false;
        return crypto.timingSafeEqual(derived, stored);
    } catch (_err) {
        return false;
    }
}

/**
 * Registers a new local account.
 * @param {string} username
 * @param {string} password
 * @param {object|null} initialSave
 * @returns {{ ok: true, username: string, saveData: object|null } | { ok: false, message: string }}
 */
function registerAccount(username, password, initialSave = null) {
    const cleanName = normalizeUsername(username);
    if (!USERNAME_REGEX.test(cleanName)) {
        return {
            ok: false,
            message: 'Username must be 2–20 characters (letters, numbers, spaces, _ or -).'
        };
    }

    if (typeof password !== 'string' || password.length < 3 || password.length > 128) {
        return {
            ok: false,
            message: 'Password must be between 3 and 128 characters.'
        };
    }

    const db = loadAccounts();
    const key = cleanName.toLowerCase();

    if (Object.prototype.hasOwnProperty.call(db, key)) {
        return {
            ok: false,
            message: 'That username is already registered.'
        };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const saveCopy = (initialSave && typeof initialSave === 'object') ? cloneValue(initialSave) : null;
    const now = Date.now();

    db[key] = {
        username: cleanName,
        salt,
        hash,
        createdAt: now,
        updatedAt: now,
        saveData: saveCopy
    };

    if (!persistAccounts()) {
        delete db[key];
        return {
            ok: false,
            message: 'Failed to save new account on server.'
        };
    }

    return {
        ok: true,
        username: cleanName,
        saveData: cloneValue(saveCopy)
    };
}

/**
 * Authenticates an existing account using scrypt + timingSafeEqual.
 * @param {string} username
 * @param {string} password
 * @returns {{ ok: true, username: string, saveData: object|null } | { ok: false, message: string }}
 */
function loginAccount(username, password) {
    const cleanName = normalizeUsername(username);
    if (!cleanName || typeof password !== 'string' || password.length === 0) {
        return {
            ok: false,
            message: 'Please enter both username and password.'
        };
    }

    const db = loadAccounts();
    const key = cleanName.toLowerCase();
    const record = Object.prototype.hasOwnProperty.call(db, key) ? db[key] : null;

    if (!record || !verifyPassword(password, record.salt, record.hash)) {
        return {
            ok: false,
            message: 'Invalid username or password.'
        };
    }

    return {
        ok: true,
        username: record.username,
        saveData: cloneValue(record.saveData)
    };
}

/**
 * Persists updated RPG progress for an existing account.
 * @param {string} username
 * @param {object} saveData
 * @returns {{ ok: true, username: string, saveData: object } | { ok: false, message: string }}
 */
function saveAccountProgress(username, saveData) {
    const cleanName = normalizeUsername(username);
    if (!cleanName) {
        return { ok: false, message: 'Missing account username.' };
    }
    if (!saveData || typeof saveData !== 'object' || Array.isArray(saveData)) {
        return { ok: false, message: 'Invalid save data.' };
    }

    const db = loadAccounts();
    const key = cleanName.toLowerCase();
    const record = Object.prototype.hasOwnProperty.call(db, key) ? db[key] : null;

    if (!record) {
        return { ok: false, message: 'Account not found.' };
    }

    const saveCopy = cloneValue(saveData);
    if (!saveCopy) {
        return { ok: false, message: 'Save data could not be serialized.' };
    }

    record.saveData = saveCopy;
    record.updatedAt = Date.now();

    if (!persistAccounts()) {
        return { ok: false, message: 'Failed to write account save to disk.' };
    }

    return {
        ok: true,
        username: record.username,
        saveData: cloneValue(saveCopy)
    };
}

module.exports = {
    registerAccount,
    loginAccount,
    saveAccountProgress
};
