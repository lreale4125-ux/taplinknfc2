const path = require('path');
const QRCode = require('qrcode');
const fs = require('fs/promises');
const { exec } = require('child_process');

const QR_BASE_DIR = path.join(__dirname, '../../public/qrcodes');
const SCRIPT_DIR = path.join(__dirname, '../../scripts');
const PYTHON_SCRIPT_PATH = path.join(SCRIPT_DIR, 'make_qr_3mf.py');
const PYTHON_VENV_PATH = path.join(SCRIPT_DIR, 'qr_env/bin/python'); 
const BASE_MODEL_PATH = path.join(SCRIPT_DIR, 'base.3mf');

async function generateAndSaveQR(keychainId) {
    const baseUrl = process.env.CORS_ORIGIN || 'https://taplinknfc.it';
    const qrData = `${baseUrl}/k/${encodeURIComponent(keychainId)}`;
    
    const pngPath = path.join(QR_BASE_DIR, 'qr_png', `${keychainId}.png`);
    const m3mfPath = path.join(QR_BASE_DIR, 'qr_3mf', `${keychainId}.3mf`);

    try {
        await fs.mkdir(path.dirname(pngPath), { recursive: true });
        await fs.mkdir(path.dirname(m3mfPath), { recursive: true });

        await QRCode.toFile(pngPath, qrData, { color: { dark: '#000000', light: '#FFFFFF' }, width: 1024 });

        // Esegui script Python solo se l'ambiente esiste
        try {
            await fs.access(PYTHON_VENV_PATH);
            const command = `"${PYTHON_VENV_PATH}" "${PYTHON_SCRIPT_PATH}" --input-3mf "${BASE_MODEL_PATH}" --output-3mf "${m3mfPath}" --qr-data "${qrData}"`;
            await new Promise((resolve) => exec(command, (err) => resolve())); // Non bloccare se fallisce python
        } catch (e) { console.warn("Python environment not found, skipping 3MF"); }

    } catch (err) {
        console.error(`QR Generation error: ${err.message}`);
    }
}

module.exports = { generateAndSaveQR };