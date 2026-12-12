const os = require("os");
const { Op } = require("sequelize");
const { sqManager } = require("@core/mysql");
const { SystemSetting } = require("@models/system/systemSetting");
const { OperationLog } = require("@models/system/operationLog");
const { User } = require("@models/user");
const { Article } = require("@models/blog/article");
const { Comment } = require("@models/blog/comment");

const SETTING_GROUPS = ["basic", "security", "notification"];

const SETTING_DEFAULTS = {
  basic: {
    system_name: "HcAdmin",
    system_version: "1.1",
    admin_email: "",
    language: "zh-CN",
    timezone: "Asia/Shanghai",
  },
  security: {
    password_complexity: true,
    password_expiry_days: 0,
    max_login_attempts: 5,
    session_timeout: 60,
    two_factor_auth: false,
  },
  notification: {
    email_enabled: false,
    smtp_server: "",
    smtp_port: 465,
    sender_email: "",
    system_alerts: true,
    security_events: true,
  },
};

function parseValue(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

class SystemSettingService {
  static async getSettings() {
    const rows = await SystemSetting.findAll({ order: [["id", "ASC"]] });
    const result = JSON.parse(JSON.stringify(SETTING_DEFAULTS));
    rows.forEach((row) => {
      if (!result[row.group]) result[row.group] = {};
      result[row.group][row.key] = parseValue(row.value);
    });
    return result;
  }

  // 登录/注册时读取一次，决定本次会话的 JWT 和 Cookie TTL
  static async getSessionTimeoutSeconds() {
    const row = await SystemSetting.findOne({ where: { key: "session_timeout" } });
    const raw = parseValue(row?.value);
    const minutes = Number(raw);
    const safeMinutes = Number.isFinite(minutes) ? Math.min(480, Math.max(5, Math.round(minutes))) : 60;
    return safeMinutes * 60;
  }

  static async saveSettings(body = {}) {
    const saved = [];
    for (const group of SETTING_GROUPS) {
      const values = body[group];
      if (!values || typeof values !== "object") continue;
      for (const [key, raw] of Object.entries(values)) {
        if (!(key in SETTING_DEFAULTS[group])) continue;
        const value = typeof raw === "object" ? JSON.stringify(raw) : String(raw ?? "");
        const row = await SystemSetting.findOne({ where: { key } });
        if (row) await row.update({ value, group });
        else await SystemSetting.create({ key, value, group });
        saved.push(key);
      }
    }
    return { saved, settings: await this.getSettings() };
  }
}

class OperationLogService {
  static async list(query = {}) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(query.page_size) || 20));
    const where = {};

    if (query.method) where.method = String(query.method).toUpperCase();
    if (query.path) where.path = { [Op.like]: `%${query.path}%` };
    if (query.status) where.status = Number(query.status);
    if (query.username) where.username = { [Op.like]: `%${query.username}%` };
    if (query.start || query.end) {
      const range = {};
      if (query.start) range[Op.gte] = new Date(query.start);
      if (query.end) range[Op.lte] = new Date(query.end);
      where.created_at = range;
    }

    const result = await OperationLog.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      raw: true,
    });

    // 补用户名快照（旧日志可能没有 username）
    const userIds = [...new Set(result.rows.map((row) => row.user_id).filter(Boolean))];
    if (userIds.length) {
      const users = await User.findAll({
        where: { id: { [Op.in]: userIds } },
        attributes: ["id", "username"],
        raw: true,
      });
      const map = Object.fromEntries(users.map((u) => [u.id, u.username]));
      result.rows.forEach((row) => {
        if (!row.username) row.username = map[row.user_id] || "";
      });
    }

    return {
      list: result.rows,
      meta: {
        page,
        page_size: pageSize,
        total: result.count,
        total_pages: Math.ceil(result.count / pageSize),
      },
    };
  }

  static async clear() {
    await OperationLog.truncate({ force: true });
    return { cleared: true };
  }

  static async create(data) {
    try {
      return await OperationLog.create(data);
    } catch (error) {
      // 日志写入失败不能影响业务请求
      console.error("[operation-log] 写入失败:", error.message);
      return null;
    }
  }
}

class SystemMonitorService {
  static async get() {
    const started = Date.now();
    let database = { status: "error", latency_ms: 0 };
    try {
      await sqManager.sequelize.authenticate();
      database = { status: "ok", latency_ms: Date.now() - started };
    } catch (error) {
      database = { status: "error", latency_ms: Date.now() - started, message: error.message };
    }

    const [articles, comments, users] = await Promise.all([
      Article.count().catch(() => 0),
      Comment.count().catch(() => 0),
      User.count().catch(() => 0),
    ]);

    const memory = process.memoryUsage();
    return {
      server: {
        uptime_seconds: Math.floor(process.uptime()),
        node_version: process.version,
        platform: process.platform,
        pid: process.pid,
        memory: {
          rss_mb: Math.round(memory.rss / 1024 / 1024),
          heap_used_mb: Math.round(memory.heapUsed / 1024 / 1024),
          heap_total_mb: Math.round(memory.heapTotal / 1024 / 1024),
        },
        os: {
          total_mem_mb: Math.round(os.totalmem() / 1024 / 1024),
          free_mem_mb: Math.round(os.freemem() / 1024 / 1024),
          load_avg: os.loadavg(),
          cpu_count: os.cpus().length,
          hostname: os.hostname(),
        },
      },
      database,
      counts: { articles, comments, users },
      checked_at: new Date().toISOString(),
    };
  }
}

module.exports = {
  SystemSettingService,
  OperationLogService,
  SystemMonitorService,
  SETTING_GROUPS,
  SETTING_DEFAULTS,
};
