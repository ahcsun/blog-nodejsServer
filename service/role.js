const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { RolePermission } = require("@models/rolePermission");

/**
 * 数据访问层：角色表 CRUD
 */
class RoleDao {
  static async findAll() {
    return await Role.findAll({
      order: [["id", "ASC"]],
      attributes: ["id", "name", "code", "description", "isCategory", "isDefault", "p_id"],
    });
  }

  static async findById(id) {
    return await Role.findByPk(id);
  }

  static async findPermissionsByRoleId(roleId) {
    const role = await Role.findByPk(roleId, {
      include: [
        {
          model: Permission,
          as: "permissions",
          attributes: ["id", "code"],
          through: { attributes: [] },
        },
      ],
    });
    if (!role) {
      throw new global.errs.NotFound("角色不存在");
    }
    return (role.permissions || []).map((p) => p.code);
  }
}

/**
 * 业务层：角色树、角色权限
 */
class RoleService {
  // 角色树（含 isCategory 分类节点）
  static async tree() {
    const list = await RoleDao.findAll();
    const map = new Map();
    const tree = [];

    for (const role of list) {
      map.set(role.id, {
        id: role.id,
        name: role.name,
        code: role.code,
        description: role.description,
        isCategory: role.isCategory,
        isDefault: role.isDefault,
        p_id: role.p_id,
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

  // 某角色拥有的权限 code 列表
  static async permissions(req) {
    const id = req.v.get("path.id");
    return await RoleDao.findPermissionsByRoleId(id);
  }
}

module.exports = {
  RoleDao,
  RoleService,
};