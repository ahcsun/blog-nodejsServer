/**
 * @description 种子数据初始化：角色、权限（树形）、角色权限关联
 * @description Seed data: roles, permissions (tree), role-permissions
 */
const { Menu } = require("@models/menu");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { RolePermission } = require("@models/rolePermission");
const { chalkINFO, chalkSUCCESS, chalkERROR } = require("@lib/chalkTip.js");

// ========== 菜单种子 (permissions 配所需权限码，null 表示无需权限) ==========
const MENUS = [
  // 顶层：功能
  { id: 1, p_id: null, name: "功能", url: null, type: 0, icon: "puzzle-piece", permissions: null, sort: 0 },
  // 功能 -> 访问控制
  { id: 2, p_id: 1, name: "访问控制", url: "/control", type: 0, icon: "folder-o", permissions: null, sort: 0 },
  { id: 3, p_id: 2, name: "用户管理", url: "/user", type: 0, icon: "file-o", permissions: "user:read", sort: 0 },
  { id: 4, p_id: 2, name: "角色管理", url: "/role", type: 0, icon: "file-o", permissions: "access:role-manage", sort: 0 },
  { id: 5, p_id: 2, name: "权限管理", url: "/permission", type: 0, icon: "file-o", permissions: "access:permission-config", sort: 0 },
  // 功能 -> 内嵌网页（外链，无需权限）
  { id: 6, p_id: 1, name: "内嵌网页", url: "/iframe", type: 0, icon: "globe", permissions: null, sort: 0 },
  { id: 7, p_id: 6, name: "国家统计局", url: "http://www.stats.gov.cn/", type: 0, icon: "file-o", permissions: null, sort: 0 },
  { id: 8, p_id: 6, name: "中国裁判文书网", url: "https://wenshu.court.gov.cn/", type: 0, icon: "file-o", permissions: null, sort: 0 },
  { id: 9, p_id: 6, name: "银保监会", url: "http://www.cbirc.gov.cn/cn/view/pages/index/index.html", type: 0, icon: "file-o", permissions: null, sort: 0 },

  // 顶层：项目
  { id: 10, p_id: null, name: "项目", url: null, type: 0, icon: "folder", permissions: null, sort: 0 },
  // 项目 -> 博客管理系统
  { id: 11, p_id: 10, name: "博客管理系统", url: "/blog", type: 0, icon: "folder-o", permissions: null, sort: 1 },
  { id: 12, p_id: 11, name: "分析概况", url: "/home", type: 0, icon: "file-o", permissions: "content:read", sort: 1 },
  { id: 13, p_id: 11, name: "文章管理", url: null, type: 0, icon: "folder-o", permissions: null, sort: 2 },
  { id: 14, p_id: 13, name: "文章列表", url: "/article", type: 0, icon: "file-o", permissions: "content:read", sort: 1 },
  { id: 15, p_id: 13, name: "文章分类", url: "/category", type: 0, icon: "file-o", permissions: "category:read", sort: 2 },
  { id: 16, p_id: 11, name: "评论管理", url: "/comment", type: 0, icon: "file-o", permissions: "content:read", sort: 3 },
  { id: 17, p_id: 11, name: "相册管理", url: "/album", type: 0, icon: "file-o", permissions: "content:read", sort: 4 },
  { id: 18, p_id: 11, name: "站点设置", url: null, type: 0, icon: "folder-o", permissions: null, sort: 5 },
  { id: 19, p_id: 18, name: "基础配置", url: "/basic", type: 0, icon: "file-o", permissions: "site:setting", sort: 1 },
  { id: 20, p_id: 18, name: "关于页面", url: "/about", type: 0, icon: "file-o", permissions: "site:setting", sort: 2 },
  { id: 21, p_id: 18, name: "页脚配置", url: "/footer", type: 0, icon: "file-o", permissions: "site:setting", sort: 4 },
];

// ========== 角色种子（id 显式 1~18，对齐前端 rolePermissions 的 key）==========
const ROLES = [
  // 顶层分类
  { id: 1, name: "系统管理", code: "category_system", isCategory: true, p_id: null },
  { id: 2, name: "项目管理", code: "category_project", isCategory: true, p_id: null },
  { id: 3, name: "用户管理", code: "category_user", isCategory: true, p_id: null },

  // 系统管理分类
  { id: 4, name: "超级管理员", code: "super_admin", p_id: 1 },
  { id: 5, name: "安全管理员", code: "security_admin", p_id: 1 },
  { id: 6, name: "运维管理", code: "category_ops", isCategory: true, p_id: 1 },
  { id: 7, name: "运维管理员", code: "ops_admin", p_id: 6 },
  { id: 8, name: "数据库管理员", code: "db_admin", p_id: 6 },
  { id: 9, name: "系统监控员", code: "system_monitor", p_id: 6 },

  // 项目管理分类
  { id: 10, name: "博客管理系统", code: "category_blog", isCategory: true, p_id: 2 },
  { id: 11, name: "内容管理", code: "category_content", isCategory: true, p_id: 10 },
  { id: 12, name: "内容主管", code: "content_manager", p_id: 11 },
  { id: 13, name: "内容编辑", code: "content_editor", p_id: 11 },
  { id: 14, name: "内容审核", code: "content_reviewer", p_id: 11 },

  // 用户管理分类
  { id: 15, name: "用户管理员", code: "user_admin", p_id: 3 },
  { id: 16, name: "用户审核员", code: "user_reviewer", p_id: 3 },
  { id: 17, name: "VIP用户", code: "vip_user", p_id: 3 },
  { id: 18, name: "普通用户", code: "normal_user", p_id: 3, isDefault: true },
];

// ========== 权限种子（树形，支撑多子系统）==========
// id 连续 1~29，按模块排序：用户管理 1~5、访问控制 6~9、系统管理 10~14、博客管理系统 15~29 预留 CMS 等新系统
const PERMISSIONS = [
  // ---------- 用户管理 ----------
  { id: 1, name: "用户管理", code: null, module: "user", isCategory: true, p_id: null },
  { id: 2, name: "查看用户", code: "user:read", module: "user", p_id: 1 },
  { id: 3, name: "创建用户", code: "user:create", module: "user", p_id: 1 },
  { id: 4, name: "编辑用户", code: "user:update", module: "user", p_id: 1 },
  { id: 5, name: "删除用户", code: "user:delete", module: "user", p_id: 1 },

  // ---------- 访问控制 ----------
  { id: 6, name: "访问控制", code: null, module: "access", isCategory: true, p_id: null },
  { id: 7, name: "权限分配", code: "access:assign", module: "access", p_id: 6 },
  { id: 8, name: "角色管理", code: "access:role-manage", module: "access", p_id: 6 },
  { id: 9, name: "权限配置", code: "access:permission-config", module: "access", p_id: 6 },

  // ---------- 系统管理 ----------
  { id: 10, name: "系统管理", code: null, module: "system", isCategory: true, p_id: null },
  { id: 11, name: "系统设置", code: "system:settings", module: "system", p_id: 10 },
  { id: 12, name: "查看日志", code: "system:logs", module: "system", p_id: 10 },
  { id: 13, name: "系统监控", code: "system:monitor", module: "system", p_id: 10 },
  { id: 14, name: "数据备份", code: "system:db-backup", module: "system", p_id: 10 },

  // ---------- 博客管理系统 ----------
  { id: 15, name: "博客管理系统", code: null, module: "blog", isCategory: true, p_id: null },
  { id: 16, name: "分类管理", code: null, module: "category", isCategory: true, p_id: 15 },
  { id: 17, name: "查看分类", code: "category:read", module: "category", p_id: 16 },
  { id: 18, name: "创建分类", code: "category:create", module: "category", p_id: 16 },
  { id: 19, name: "编辑分类", code: "category:update", module: "category", p_id: 16 },
  { id: 20, name: "删除分类", code: "category:delete", module: "category", p_id: 16 },

  { id: 21, name: "内容管理", code: null, module: "content", isCategory: true, p_id: 15 },
  { id: 22, name: "内容总览", code: "content:read-all", module: "content", p_id: 21 },
  { id: 23, name: "查看内容", code: "content:read", module: "content", p_id: 21 },
  { id: 24, name: "创建内容", code: "content:create", module: "content", p_id: 21 },
  { id: 25, name: "编辑内容", code: "content:update", module: "content", p_id: 21 },
  { id: 26, name: "发布内容", code: "content:publish", module: "content", p_id: 21 },
  { id: 27, name: "删除内容", code: "content:delete", module: "content", p_id: 21 },
  { id: 28, name: "审核内容", code: "content:review", module: "content", p_id: 21 },

  { id: 29, name: "站点设置", code: "site:setting", module: "site", p_id: 15 },

  // ---------- CMS 管理（预留，后续扩展）----------
  // { id: 30, name: "CMS管理", code: null, module: "cms", isCategory: true, p_id: null },
  // { id: 31, name: "页面管理", code: null, module: "page", isCategory: true, p_id: 30 },
  // { id: 32, name: "查看页面", code: "page:read", module: "page", p_id: 31 },
  // ...
];

// ========== 角色-权限映射，对齐前端 rolePermissions ==========
const ROLE_PERMISSIONS = {
  4: [
    "user:read", "user:create", "user:update", "user:delete",
    "category:read", "category:create", "category:update", "category:delete",
    "content:read-all", "content:read", "content:create", "content:update", "content:publish", "content:delete", "content:review",
    "access:assign", "access:role-manage", "access:permission-config",
    "system:settings", "system:logs", "system:monitor", "system:db-backup", "site:setting",
  ],
  5: ["access:assign", "access:role-manage", "access:permission-config", "system:logs", "system:monitor"],
  7: ["system:logs", "system:monitor"],
  8: ["system:logs", "system:monitor", "system:db-backup"],
  9: ["system:monitor"],
  12: ["content:read-all", "content:read", "content:create", "content:update", "content:publish", "content:delete", "content:review"],
  13: ["content:read", "content:create", "content:update", "content:delete"],
  14: ["content:read-all", "content:read", "content:review"],
  15: ["user:read", "user:create", "user:update", "user:delete"],
  16: ["user:read"],
  17: [],
  18: [],
};

/**
 * 初始化种子数据
 * 幂等：表里已有数据就跳过，不会重复插入
 */
async function initSeedData() {
  try {
    // 菜单
    const menuCount = await Menu.count();
    if (menuCount === 0) {
      chalkINFO("开始初始化菜单种子数据...");
      await Menu.bulkCreate(MENUS, { validate: true });
      chalkSUCCESS(`菜单种子数据初始化完成，共 ${MENUS.length} 条`);
    } else {
      chalkINFO(`menus 表已有 ${menuCount} 条数据，跳过菜单种子`);
    }

    // 角色
    const roleCount = await Role.count();
    if (roleCount === 0) {
      chalkINFO("开始初始化角色种子数据...");
      await Role.bulkCreate(ROLES, { validate: true });
      chalkSUCCESS(`角色种子数据初始化完成，共 ${ROLES.length} 条`);
    } else {
      chalkINFO(`roles 表已有 ${roleCount} 条数据，跳过角色种子`);
    }

    // 权限（树形）
    const permCount = await Permission.count();
    if (permCount === 0) {
      chalkINFO("开始初始化权限种子数据...");
      await Permission.bulkCreate(PERMISSIONS, { validate: true });
      chalkSUCCESS(`权限种子数据初始化完成，共 ${PERMISSIONS.length} 条`);
    } else {
      chalkINFO(`permissions 表已有 ${permCount} 条数据，跳过权限种子`);
    }

    // 角色-权限关联（只关联叶子权限，即 code 非 null 的）
    const rpCount = await RolePermission.count();
    if (rpCount === 0) {
      chalkINFO("开始初始化角色权限关联...");
      const allPerms = await Permission.findAll({ attributes: ["id", "code"] });
      const codeToId = new Map(allPerms.filter((p) => p.code).map((p) => [p.code, p.id]));

      const records = [];
      for (const [roleId, codes] of Object.entries(ROLE_PERMISSIONS)) {
        for (const code of codes) {
          const permId = codeToId.get(code);
          if (!permId) {
            chalkERROR(`权限 code 不存在: ${code}`);
            continue;
          }
          records.push({ role_id: Number(roleId), permission_id: permId });
        }
      }
      await RolePermission.bulkCreate(records);
      chalkSUCCESS(`角色权限关联初始化完成，共 ${records.length} 条`);
    } else {
      chalkINFO(`role_permissions 表已有 ${rpCount} 条数据，跳过关联种子`);
    }

    // 显式指定 id 插入后，同步 AUTO_INCREMENT，避免后续新增主键冲突
    const maxMenuId = Math.max(...MENUS.map((m) => m.id));
    const maxRoleId = Math.max(...ROLES.map((r) => r.id));
    const maxPermId = Math.max(...PERMISSIONS.map((p) => p.id));
    await Menu.sequelize.query(`ALTER TABLE menus AUTO_INCREMENT = ${maxMenuId + 1}`);
    await Role.sequelize.query(`ALTER TABLE roles AUTO_INCREMENT = ${maxRoleId + 1}`);
    await Permission.sequelize.query(`ALTER TABLE permissions AUTO_INCREMENT = ${maxPermId + 1}`);
    chalkSUCCESS(`AUTO_INCREMENT 已同步：menus=${maxMenuId + 1}, roles=${maxRoleId + 1}, permissions=${maxPermId + 1}`);
  } catch (error) {
    chalkERROR(`种子数据初始化失败: ${error.message}`);
    throw error;
  }
}

module.exports = { initSeedData };