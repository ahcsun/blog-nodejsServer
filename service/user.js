/**
 * @description 用户的数据访问对象
 * @description Data Access Objects for Administrators
 * @author huangchang
 */
const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");
const { User } = require("@models/user");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { UserRole } = require("@models/userRole");
const { generateToken } = require("@lib/jwt");

/**
 * 数据访问层：只做数据库操作，不处理请求、不签发 token
 */
class UserDao {
  /** 账户是否存在（支持批量判重） */
  static async isExist(fileds, type) {
    const res = await User.count({
      where: { [type]: { [Op.in]: fileds } },
    });
    return res === fileds.length;
  }

  // 创建用户
  static async create({ email, password, username }) {
    return await User.create({ username, email, password });
  }

  // 验证账户：查库 + 密码比对，返回 user
  static async verify(email, plainPassword) {
    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new global.errs.Existing("账号不存在，请重新输入");
    }
    const correct = bcrypt.compareSync(plainPassword, user.password);
    if (!correct) {
      throw new global.errs.Existing("密码不正确，请重新输入");
    }
    return user;
  }

  // 查询用户信息（不含密码）
  static async detail(id) {
    const user = await User.findOne({
      where: { id },
      attributes: { exclude: ["password"] },
    });
    if (!user) {
      throw new global.errs.NotFound("账号不存在或者已被禁用，请联系管理员！");
    }
    return user;
  }

  static async findById(id) {
    return await User.findByPk(id);
  }

  // 删除用户
  static async destroy(id) {
    const user = await User.findByPk(id);
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }
    return await user.destroy();
  }

  // 更新用户
  static async update(id, data) {
    const user = await User.findByPk(id);
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }
    return await user.update(data);
  }

  // 查询用户角色和权限（通过关联一次性查出）
  static async findRolesAndPermissions(uid) {
    const user = await User.findByPk(uid, {
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "code", "name"],
          through: { attributes: [] },
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["code"],
              through: { attributes: [] },
            },
          ],
        },
      ],
    });
    if (!user) {
      throw new global.errs.NotFound("用户不存在");
    }
    const roles = [];
    const permissions = new Set();
    for (const role of user.roles || []) {
      roles.push({ id: role.id, code: role.code, name: role.name });
      for (const perm of role.permissions || []) {
        permissions.add(perm.code);
      }
    }
    return { roles, permissions: [...permissions] };
  }

  // 查询默认角色（新用户注册自动绑定）
  static async findDefaultRole() {
    const role = await Role.findOne({ where: { isDefault: true, isCategory: false } });
    if (!role) {
      throw new global.errs.NotFound("系统未配置默认角色，请联系管理员");
    }
    return role;
  }

  // 给用户绑定角色
  static async bindRoles(uid, roleIds) {
    const records = roleIds.map((role_id) => ({ user_id: uid, role_id }));
    return await UserRole.bulkCreate(records);
  }

  // 解绑用户所有角色
  static async unbindRoles(uid) {
    return await UserRole.destroy({ where: { user_id: uid } });
  }

  // 查询用户密码（用于修改密码时比对）
  static async findPasswordById(id) {
    const user = await User.findByPk(id, { attributes: ["id", "password"] });
    if (!user) {
      throw new global.errs.NotFound("用户不存在");
    }
    return user;
  }

  // 更新用户密码（model 的 set 钩子会 bcrypt）
  static async updatePassword(id, newPassword) {
    const user = await User.findByPk(id);
    if (!user) {
      throw new global.errs.NotFound("用户不存在");
    }
    user.password = newPassword;
    return await user.save();
  }

  static async list(query = {}) {
    const { id, email, status, username, page = 1, page_size = 10 } = query;
    const filter = {};
    if (email) filter.email = email;
    if (id) filter.id = id;
    if (status) filter.status = status;
    if (username) filter.username = { [Op.like]: `%${username}%` };

    const user = await User.findAndCountAll({
      where: filter,
      limit: page_size,
      offset: (page - 1) * page_size,
      order: [["id", "DESC"]],
      attributes: { exclude: ["password"] },
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "code", "name"],
          through: { attributes: [] },
        },
      ],
      distinct: true,
    });

    return {
      data: user.rows,
      meta: {
        current_page: page,
        per_page: page_size,
        count: user.count,
        total: user.count,
        total_pages: Math.ceil(user.count / page_size),
      },
    };
  }
}

/**
 * 业务层：处理请求参数、调 DAO、做业务校验、签发 token
 */
class UserService {
  // 用户注册：邮箱查重 + 创建 + 绑定默认角色 + 签 token
  static async register(req) {
    const { email, password, username, status } = req.v.get("body");

    // 业务校验：邮箱是否已注册
    if (await UserDao.isExist([email], "email")) {
      throw new global.errs.Existing("邮箱已被注册，请重新输入邮箱");
    }

    // 创建用户
    const user = await UserDao.create({ email, password, username, status });

    // 绑定默认角色
    const defaultRole = await UserDao.findDefaultRole();
    await UserDao.bindRoles(user.id, [defaultRole.id]);

    // 返回同登录结构
    return await this._buildLoginPayload(user.id);
  }

  // 用户登录：verify + 签 token + 返回角色权限
  static async login(req) {
    const { email, password } = req.v.get("body");
    const user = await UserDao.verify(email, password);
    return await this._buildLoginPayload(user.id);
  }

  // 注销：JWT 无状态，后端仅返回成功，前端删 token
  static async logout(req) {
    return { msg: "已注销" };
  }

  // 获取用户信息（含角色权限）
  static async userInfo(req) {
    const user = await UserDao.detail(req.auth.uid);
    const { roles, permissions } = await UserDao.findRolesAndPermissions(req.auth.uid);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      roles,
      permissions,
    };
  }

  // 用户列表
  static async list(req) {
    const query = req.v.get("query");
    return await UserDao.list(query);
  }

  // 单个用户详情
  static async detail(req) {
    const id = req.v.get("path.id");
    const user = await UserDao.detail(id);
    const { roles, permissions } = await UserDao.findRolesAndPermissions(id);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      roles,
      permissions,
    };
  }

  // 更新用户
  static async update(req) {
    const id = req.v.get("path.id");
    const data = {};
    const body = req.v.get("body");
    if (body.username !== undefined) data.username = body.username;
    if (body.email !== undefined) data.email = body.email;
    if (body.status !== undefined) data.status = body.status;

    await UserDao.update(id, data);
    return await UserService.detail(req);
  }

  // 删除用户（软删除）—— 兼容 path.id 和 body.id
  static async destroy(req) {
    const id = req.v.get("path.id") || req.v.get("body.id");
    await UserDao.destroy(id);
    return { id };
  }

  // 分配角色
  static async assignRoles(req) {
    const id = req.v.get("path.id");
    const { roleIds } = req.v.get("body");

    const user = await UserDao.findById(id);
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }

    await UserDao.unbindRoles(id);
    if (roleIds && roleIds.length) {
      await UserDao.bindRoles(id, roleIds);
    }

    return await UserService.detail(req);
  }

  // 修改密码：比对旧密码 + 更新新密码
  static async updatePassword(req) {
    const { oldPassword, newPassword } = req.v.get("body");
    const user = await UserDao.findPasswordById(req.auth.uid);
    if (!bcrypt.compareSync(oldPassword, user.password)) {
      throw new global.errs.Existing("旧密码不正确");
    }
    await UserDao.updatePassword(req.auth.uid, newPassword);
    return { msg: "密码修改成功" };
  }

  // 登录/注册成功后统一构建返回数据
  static async _buildLoginPayload(uid) {
    const token = generateToken(uid);
    const user = await UserDao.detail(uid);
    const { roles, permissions } = await UserDao.findRolesAndPermissions(uid);

    return {
      token,
      userInfo: {
        id: user.id,
        username: user.username,
        email: user.email,
        roles,
        permissions,
      },
    };
  }
}

module.exports = {
  UserDao,
  UserService,
};