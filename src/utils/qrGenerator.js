
const path = require('path');
const QRCode = require('qrcode');
const fs = require('fs/promises');
const { exec } = require('child_process');

const QR_BASE_DIR = path.join(__dirname, '../../public/qrcodes');
const PNG_SUBDIR = 'qr_png';
const M3MF_SUBDIR = 'qr_3mf';
const SCRIPT_DIR = path.join(__dirname, '../../scripts');
const PYTHON_SCRIPT_PATH = path.join(SCRIPT_DIR, 'make_qr_3mf.py');
// Assumiamo che l'env sia stato copiato correttamente in scripts/qr_env
const PYTHON_VENV_PATH = path.join(SCRIPT_DIR, 'qr_env/bin/python'); 
const BASE_MODEL_PATH = path.join(SCRIPT_DIR, 'base.3mf');
const QR_SIZE_MM = 25;

async function generateAndSaveQR(keychainId) {
    const baseUrl = process.env.CORS_ORIGIN || 'https://taplinknfc.it';
    const qrData = `${baseUrl}/k/${encodeURIComponent(keychainId)}`;
    
    const pngDir = path.join(QR_BASE_DIR, PNG_SUBDIR);
    const m3mfDir = path.join(QR_BASE_DIR, M3MF_SUBDIR);

    try {
        await fs.mkdir(pngDir, { recursive: true });
        await fs.mkdir(m3mfDir, { recursive: true });

        // Generazione PNG
        const pngPath = path.join(pngDir, `${keychainId}.png`);
        await QRCode.toFile(pngPath, qrData, {
            color: { dark: '#000000', light: '#FFFFFF' },
            errorCorrectionLevel: 'M',
            width: 1024, 
            type: 'png'
        });

        // Generazione 3MF via Python
        const m3mfPath = path.join(m3mfDir, `${keychainId}.3mf`);
        
        // Verifica esistenza file necessari
        try {
            await fs.access(PYTHON_SCRIPT_PATH);
            await fs.access(BASE_MODEL_PATH);
        } catch (e) {
            console.warn('⚠️ Python script or base model missing. Skipping 3MF generation.');
            return; // Skip 3MF if files missing
        }

        const command = `"${PYTHON_VENV_PATH}" "${PYTHON_SCRIPT_PATH}" --input-3mf "${BASE_MODEL_PATH}" --output-3mf "${m3mfPath}" --qr-data "${qrData}" --qr-size-mm ${QR_SIZE_MM}`;
        
        await new Promise((resolve, reject) => {
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    console.error(`Python Error: ${stderr}`);
                    reject(error);
                } else {
                    resolve(stdout);
                }
            });
        });

        console.log(`✅ QR Generated: ${keychainId}`);

    } catch (err) {
        console.error(`❌ QR Generation failed for ${keychainId}:`, err);
        throw new Error(`QR Generation failed: ${err.message}`);
    }
}

module.exports = { generateAndSaveQR };
