const crypto = require("crypto");

const CAPTCHA_TTL = 5 * 60 * 1000;
const store = new Map();

const CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const COLORS = ["#4B6CB7", "#C0392B", "#2E86C1", "#7D3C98", "#117A65", "#B9770E"];

function randomCode(length = 4) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHARS[crypto.randomInt(0, CHARS.length)];
  }
  return code;
}

function svgImage(code) {
  const width = 120;
  const height = 40;
  const lines = Array.from({ length: 4 }, () => {
    const x1 = crypto.randomInt(0, width);
    const y1 = crypto.randomInt(0, height);
    const x2 = crypto.randomInt(0, width);
    const y2 = crypto.randomInt(0, height);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${COLORS[crypto.randomInt(0, COLORS.length)]}" stroke-width="1" opacity="0.5" />`;
  }).join("");

  const chars = code
    .split("")
    .map((char, index) => {
      const x = 16 + index * 24;
      const y = 27 + crypto.randomInt(-3, 4);
      const rotate = crypto.randomInt(-18, 18);
      const color = COLORS[crypto.randomInt(0, COLORS.length)];
      return `<text x="${x}" y="${y}" fill="${color}" font-size="22" font-family="Arial, sans-serif" font-weight="700" transform="rotate(${rotate} ${x} ${y})">${char}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#f0f2f5"/>${lines}${chars}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function cleanup() {
  const now = Date.now();
  for (const [id, item] of store) {
    if (item.expiresAt <= now) store.delete(id);
  }
}

function createCaptcha() {
  cleanup();
  const id = crypto.randomUUID();
  const code = randomCode();
  store.set(id, { code, expiresAt: Date.now() + CAPTCHA_TTL });
  return { id, image: svgImage(code), expiresIn: CAPTCHA_TTL };
}

function verifyCaptcha(id, code) {
  if (!id || !code) return false;
  const item = store.get(id);
  if (!item) return false;
  // 一次性使用，无论成功失败都删除，防止暴力重试
  store.delete(id);
  if (item.expiresAt <= Date.now()) return false;
  return item.code.toUpperCase() === String(code).trim().toUpperCase();
}

module.exports = { createCaptcha, verifyCaptcha };
