// 后端代码里写死判断的内置权限 code。
// 这些 code 已被路由/中间件引用，不能通过权限管理页面随意修改或删除，
// 否则线上权限判断会立即失效。
const SYSTEM_PERMISSION_CODES = new Set([
  "category:read",
  "category:create",
  "category:update",
  "category:delete",
  "content:read",
  "content:create",
  "content:update",
  "content:publish",
  "content:delete",
  "content:review",
  "user:read",
  "user:create",
  "user:update",
  "user:delete",
  "access:assign",
  "access:role-manage",
  "access:permission-config",
  "system:settings",
  "site:setting",
  "system:logs",
  "system:monitor",
]);

const isSystemPermissionCode = (code) => !!code && SYSTEM_PERMISSION_CODES.has(code);

module.exports = { SYSTEM_PERMISSION_CODES, isSystemPermissionCode };
