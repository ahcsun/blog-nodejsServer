const { RoleCode } = require("@lib/enum");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { RolePermission } = require("@models/rolePermission");
const { UserRole } = require("@models/userRole");
const { User } = require("@models/user");
const { Op } = require("sequelize");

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

  static async findByCode(code) {
    return await Role.findOne({ where: { code } });
  }

  static async create(data) {
    return await Role.create(data);
  }

  static async update(id, data) {
    const role = await Role.findByPk(id);
    if (!role) {
      throw new global.errs.NotFound("角色不存在");
    }
    return await role.update(data);
  }

  static async destroy(id) {
    const role = await Role.findByPk(id);
    if (!role) {
      throw new global.errs.NotFound("角色不存在");
    }
    // 检查是否有用户绑定了这个角色
    const count = await UserRole.count({ where: { role_id: id } });
    if (count > 0) {
      throw new global.errs.Forbidden("该角色下还有用户，不能删除");
    }
    // 检查是否有子角色
    const childCount = await Role.count({ where: { p_id: id } });
    if (childCount > 0) {
      throw new global.errs.Forbidden("该角色下还有子角色，不能删除");
    }
    // 删除角色权限关联
    await RolePermission.destroy({ where: { role_id: id } });
    return await role.destroy();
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

  static async replacePermissions(roleId, permissionIds) {
    // 全局 define.paranoid=true，destroy 默认软删；唯一索引 (role_id, permission_id)
    // 会让重新分配时报唯一冲突。这里必须 force 真删除。
    await RolePermission.destroy({ where: { role_id: roleId }, force: true });
    if (permissionIds && permissionIds.length) {
      const records = permissionIds.map((permission_id) => ({
        role_id: roleId,
        permission_id,
      }));
      await RolePermission.bulkCreate(records);
    }
  }

  static async findPermissionIdsByCodes(codes) {
    if (!codes || !codes.length) return [];
    const perms = await Permission.findAll({
      where: { code: { [Op.in]: codes } },
      attributes: ["id"],
    });
    return perms.map((p) => p.id);
  }

  // 统计每个角色绑定的用户数：只算未删除且状态正常的用户
  static async countUsersByRole() {
    const [links, users] = await Promise.all([
      UserRole.findAll({ attributes: ["role_id", "user_id"], raw: true }),
      User.findAll({ where: { status: 1 }, attributes: ["id"], raw: true }),
    ]);
    const activeIds = new Set(users.map((u) => u.id));
    const map = {};
    links.forEach((link) => {
      if (!activeIds.has(link.user_id)) return;
      map[link.role_id] = (map[link.role_id] || 0) + 1;
    });
    return map;
  }
}

/**
 * 业务层：角色树、角色权限
 */
class RoleService {
  // 角色树（含 isCategory 分类节点、userCount 用户数）
  static async tree() {
    const list = await RoleDao.findAll();
    const countMap = await RoleDao.countUsersByRole();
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
        userCount: countMap[role.id] || 0,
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

  // 创建角色
  static async create(req) {
    const body = req.v.get("body");
    // 前端没传 code 时自动生成，避免撞唯一索引
    const code =
      body.code ||
      `custom_role_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    if (await RoleDao.findByCode(code)) {
      throw new global.errs.Existing("角色代码已存在");
    }
    return await RoleDao.create({
      name: body.name,
      code,
      description: body.description || null,
      p_id: body.p_id || null,
      isCategory: body.isCategory || false,
      isDefault: body.isDefault || false,
    });
  }

  // 更新角色
  static async update(req) {
    const id = req.v.get("path.id");
    const current = await RoleDao.findById(id);
    if (!current) {
      throw new global.errs.NotFound("角色不存在");
    }
    if (current.code === RoleCode.SUPER_ADMIN) {
      throw new global.errs.Forbidden("超级管理员角色不可编辑");
    }
    const body = req.v.get("body");
    const data = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.code !== undefined) {
      const exist = await RoleDao.findByCode(body.code);
      if (exist && exist.id !== id) {
        throw new global.errs.Existing("角色代码已存在");
      }
      data.code = body.code;
    }
    if (body.description !== undefined) data.description = body.description;
    if (body.p_id !== undefined) data.p_id = body.p_id || null;
    if (body.isDefault !== undefined) data.isDefault = body.isDefault;
    return await RoleDao.update(id, data);
  }

  // 删除角色
  static async destroy(req) {
    const id = req.v.get("path.id");
    const current = await RoleDao.findById(id);
    if (!current) {
      throw new global.errs.NotFound("角色不存在");
    }
    if (current.code === RoleCode.SUPER_ADMIN) {
      throw new global.errs.Forbidden("超级管理员角色不可删除");
    }
    await RoleDao.destroy(id);
    return { id };
  }

  // 保存角色权限
  static async savePermissions(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const role = await RoleDao.findById(id);
    if (!role) {
      throw new global.errs.NotFound("角色不存在");
    }
    if (role.isCategory) {
      throw new global.errs.Forbidden("分类节点不能分配权限");
    }
    if (role.code === RoleCode.SUPER_ADMIN) {
      throw new global.errs.Forbidden("超级管理员权限不可修改");
    }
    let permissionIds = body.permissionIds || [];
    // 如果传的是 code 数组，转成 id
    if (permissionIds.length && typeof permissionIds[0] === "string") {
      permissionIds = await RoleDao.findPermissionIdsByCodes(permissionIds);
    }
    await RoleDao.replacePermissions(id, permissionIds);
    return await RoleDao.findPermissionsByRoleId(id);
  }
}

module.exports = {
  RoleDao,
  RoleService,
};