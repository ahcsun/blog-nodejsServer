/**
 * 把相对路径补成完整 URL
 * - 已经是 http/https 的不动
 * - 空值返回 null
 * - 其他拼接 config.server.baseURL
 */
function normalizeUrl(url) {
  if (!url) return null;
  if (typeof url !== "string") return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const baseURL = (global.config && global.config.server && global.config.server.baseURL) || "";
  if (!baseURL) return url;
  return `${baseURL}${url.startsWith("/") ? "" : "/"}${url}`;
}

module.exports = { normalizeUrl };