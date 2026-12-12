const { Permission } = require("@models/permission");
const { RolePermission } = require("@models/rolePermission");
const { isSystemPermissionCode } = require("@lib/system-permissions");

/**
 * 权限目录属于代码级配置：
 * 路由/中间件直接依赖 permission code，因此后台只允许查看和分配，
 * 不允许动态新增/修改/删除权限定义。
 */
class PermissionDao {
  static async findAll() {
    return await Permission.findAll({
      order: [["id", "ASC"]],
      attributes: ["id", "name", "code", "module", "description", "isCategory", "p_id"],
    });
  }

  static async findById(id) {
    return await Permission.findByPk(id);
  }

  static async findByCode(code) {
    if (!code) return null;
    return await Permission.findOne({ where: { code } });
  }

  static async create(data) {
    return await Permission.create(data);
  }

  static async update(id, data) {
    const perm = await Permission.findByPk(id);
    if (!perm) {
      throw new global.errs.NotFound("权限不存在");
    }
    return await perm.update(data);
  }

  static async destroy(id) {
    const perm = await Permission.findByPk(id);
    if (!perm) {
      throw new global.errs.NotFound("权限不存在");
    }
    // 有子权限不能删
    const childCount = await Permission.count({ where: { p_id: id } });
    if (childCount > 0) {
      throw new global.errs.Forbidden("该权限下还有子权限，不能删除");
    }
    // 删除角色权限关联
    await RolePermission.destroy({ where: { permission_id: id } });
    return await perm.destroy();
  }
}

class PermissionService {
  // 权限树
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
        description: perm.description,
        isCategory: perm.isCategory,
        isSystem: isSystemPermissionCode(perm.code),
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

  // 新增权限
  static async create(req) {
    const body = req.v.get("body");
    if (body.code && (await PermissionDao.findByCode(body.code))) {
      throw new global.errs.Existing("权限代码已存在");
    }
    return await PermissionDao.create({
      name: body.name,
      code: body.code || null,
      description: body.description || null,
      module: body.module || null,
      isCategory: body.isCategory || false,
      p_id: body.p_id || null,
    });
  }

  // 编辑权限
  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.code !== undefined) {
      if (body.code) {
        const exist = await PermissionDao.findByCode(body.code);
        if (exist && exist.id !== id) {
          throw new global.errs.Existing("权限代码已存在");
        }
      }
      data.code = body.code || null;
    }
    if (body.description !== undefined) data.description = body.description;
    if (body.module !== undefined) data.module = body.module;
    if (body.p_id !== undefined) data.p_id = body.p_id || null;
    return await PermissionDao.update(id, data);
  }

  // 删除权限
  static async destroy(req) {
    const id = req.v.get("path.id");
    await PermissionDao.destroy(id);
    return { id };
  }
}

module.exports = {
  PermissionDao,
  PermissionService,
  PermissionService 
};