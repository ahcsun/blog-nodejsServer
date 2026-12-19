/**
 * @description 菜单的数据访问对象与业务层
 * @author huangchang
 */
const { Menu } = require("@models/menu");
const { UserDao } = require("@service/user");

class MenuDao {
  static async findAll() {
    return await Menu.findAll({
      order: [["sort", "ASC"], ["id", "ASC"]],
    });
  }
}

class MenuService {
  // 获取当前用户的路由菜单（已按权限过滤）
  static async getMenu(req) {
    const { permissions } = await UserDao.findRolesAndPermissions(req.auth.uid);
    const rows = await MenuDao.findAll();
    const tree = MenuService._buildTree(rows.map((r) => r.toJSON()));
    return MenuService._filterByPermission(tree, permissions);
  }

  // 扁平数据构树：每个节点自带 children: []
  static _buildTree(rows) {
    const map = new Map();
    for (const row of rows) {
      map.set(row.id, {
        id: row.id,
        pid: row.p_id,
        name: row.name,
        url: row.url,
        type: row.type,
        icon: row.icon,
        permissions: row.permissions,
        sort: row.sort,
        children: [],
      });
    }
    const root = [];
    for (const node of map.values()) {
      if (node.pid === null) {
        root.push(node);
      } else {
        const parent = map.get(node.pid);
        if (parent) parent.children.push(node);
      }
    }
    return root;
  }

  // 权限过滤：叶子无权限剔除，分类节点子项全空整节点隐藏
  static _filterByPermission(nodes, permissions) {
    const result = [];
    for (const node of nodes) {
      if (node.permissions && !permissions.includes(node.permissions)) {
        continue;
      }
      const next = { ...node };
      if (node.children?.length) {
        const children = MenuService._filterByPermission(node.children, permissions);
        if (!children.length) continue;
        next.children = children;
      }
      if (next.url || next.children?.length) {
        result.push(next);
      }
    }
    return result;
  }
}

module.exports = {
  MenuDao,
  MenuService,
};