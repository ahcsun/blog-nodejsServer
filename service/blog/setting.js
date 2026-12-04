const { Setting } = require("@models/blog/setting");

const VALID_GROUPS = ["site_basic", "site_about", "site_footer"];

class SettingDao {
  static async findByGroup(group) {
    return await Setting.findAll({ where: { group }, order: [["id", "ASC"]] });
  }

  static async upsert(key, value, group) {
    const row = await Setting.findOne({ where: { key } });
    if (row) return await row.update({ value, group });
    return await Setting.create({ key, value, group });
  }
}

class SettingService {
  static async getGroup(group) {
    if (!VALID_GROUPS.includes(group)) {
      throw new global.errs.ParametersException(`无效的 group: ${group}`);
    }
    const list = await SettingDao.findByGroup(group);
    const obj = {};
    list.forEach((r) => {
      try {
        obj[r.key] = JSON.parse(r.value);
      } catch {
        obj[r.key] = r.value;
      }
    });
    return obj;
  }

  static async saveGroup(group, body) {
    if (!VALID_GROUPS.includes(group)) {
      throw new global.errs.ParametersException(`无效的 group: ${group}`);
    }
    const keys = Object.keys(body);
    const results = [];
    for (const k of keys) {
      const value = typeof body[k] === "object" ? JSON.stringify(body[k]) : String(body[k] ?? "");
      results.push(await SettingDao.upsert(k, value, group));
    }
    return { group, saved: keys, total: results.length };
  }
}

module.exports = { SettingDao, SettingService, VALID_GROUPS };