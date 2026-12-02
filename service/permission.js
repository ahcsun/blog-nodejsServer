const { Permission } = require("@models/permission");

class PermissionDao {
  static async findAll() {
    return await Permission.findAll({
      order: [["id", "ASC"]],
      attributes: ["id", "name", "code", "module", "isCategory", "p_id"],
    });
  }
}

class PermissionService {
  // 权限树（含分类节点）
  static async tree() {
    const list = await PermissionDao.findAll();
    const map = new Map();
    const tree = [];

    for (const perm of list) {
      map.set(perm.id, {
        id: perm.id,
        name: perm.name,
        code: perm.code,
        module: perm.module,
        isCategory: perm.isCategory,
        p_id: perm.p_id,
        children: [],
      });
    }

    for (const node of map.values()) {
      if (node.p_id && map.has(node.p_id)) {
        map.get(node.p_id).children.push(node);
      } else {
        tree.push(node);
      }
    }

    return tree;
  }
}

module.exports = {
  PermissionDao,
  PermissionService,
};