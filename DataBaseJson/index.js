
const fs = require('fs');
const path = require('path');

class JsonDB {
    constructor(filename) {
        this.filePath = path.join(__dirname, filename);
        this.cache = null;
        this.ensureFile();
    }

    ensureFile() {
        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, '{}', 'utf8');
        }
    }

    fetchAll() {
        if (this.cache !== null) {
            return this.cache;
        }
        
        try {
            const data = fs.readFileSync(this.filePath, 'utf8');
            this.cache = JSON.parse(data);
            return this.cache;
        } catch (error) {
            return {};
        }
    }

    set(key, value) {
        const data = this.fetchAll();
        data[key] = value;
        this.cache = data;
        fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf8');
    }

    get(key) {
        const data = this.fetchAll();
        return data[key] || null;
    }

    delete(key) {
        const data = this.fetchAll();
        if (data[key]) {
            delete data[key];
            this.cache = data;
            fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf8');
        }
    }
}

module.exports = {
    Emojis: new JsonDB('emojis.json'),
    FuncoesBasicas: new JsonDB('FuncoesBasicas.json'),
    Temporario: new JsonDB('Temporario.json'),
    TempConfigs: new JsonDB('tempConfigs.json'),
    Tokens: new JsonDB('tokens.json')
};
