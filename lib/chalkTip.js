const { isProd } = require('@lib/env.js');

// 将十六进制颜色转换为最接近的ANSI颜色代码
function hexToAnsi(hex, isBackground = false) {
  const rgb = parseInt(hex.slice(1), 16);
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = (rgb >> 0) & 0xff;
  
  // 简单映射到ANSI 256色
  const ansiCode = 16 + 
    (Math.round(r / 255 * 5) * 36) + 
    (Math.round(g / 255 * 5) * 6) + 
    Math.round(b / 255 * 5);
  
  return `${isBackground ? '\x1b[48' : '\x1b[38'};5;${ansiCode}m`;
}

const chalkINFO = (v) => {
  const time = new Date().toLocaleString('zh-CN');
  const prefix = `[${time}]  INFO    `;
  if (isProd) {
    console.log(`${prefix} ${v}`);
    return;
  }
  console.log(`${hexToAnsi('#007FFF', true)}${hexToAnsi('#000000')}${prefix}\x1b[0m`,`${hexToAnsi('#0000FF')}${v}\x1b[0m`);
};

const chalkSUCCESS = (v) => {
  const time = new Date().toLocaleString('zh-CN');
  const prefix = `[${time}]  SUCCESS `;
  if (isProd) {
    return `${prefix} ${v}`;
  }
  console.log(`${hexToAnsi('#2ecc71', true)}${hexToAnsi('#000000')}${prefix}\x1b[0m`,`${hexToAnsi('#14b203')}${v}\x1b[0m`);
};

const chalkERROR = (v) => {
  const time = new Date().toLocaleString('zh-CN');
  const prefix = `[${time}]  ERROR   `;
  if (isProd) {
    return `${prefix} ${v}`;
  }
  console.log(`${hexToAnsi('#e74c3c', true)}${hexToAnsi('#000000')}${prefix}\x1b[0m`,`${hexToAnsi('#d00d0d')}${v}\x1b[0m`);
};

const chalkWARN = (v) => {
  const time = new Date().toLocaleString('zh-CN');
  const prefix = `[${time}]  WARN    `;
  if (isProd) {
    return `${prefix} ${v}`;
  }
  console.log(`${hexToAnsi('#FFA500', true)}${hexToAnsi('#000000')}${prefix}\x1b[0m`,`${hexToAnsi('#f59002')}${v}\x1b[0m`);
};

module.exports = {
  chalkINFO,
  chalkSUCCESS,
  chalkWARN,
  chalkERROR
}
