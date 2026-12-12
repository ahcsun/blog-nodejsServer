/**
 * @description 用户的数据访问对象
 * @description Data Access Objects for Administrators
 * @author huangchang
 */
const { RoleCode } = require("@lib/enum");
const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");
const { User } = require("@models/user");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { UserRole } = require("@models/userRole");
const { generateToken } = require("@lib/jwt");
const { createCaptcha } = require("@lib/captcha");

// 忘记密码验证码：内存存储，10 分钟有效。
// 单机开发足够；多实例部署时应换成 Redis 或数据库表。
const resetCodes = new Map(); // key: email, value: { code, expiresAt }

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
    if (Number(user.status) !== 1) {
      throw new global.errs.Forbidden("账号已被禁用，请联系管理员");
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
    // 同 role_permissions：软删会撞 (user_id, role_id) 唯一索引，必须 force
    return await UserRole.destroy({ where: { user_id: uid }, force: true });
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
      rows: user.rows,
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
  static async register(req, expiresIn) {
    const { email, password, username } = req.v.get("body");

    // 业务校验：邮箱是否已注册
    if (await UserDao.isExist([email], "email")) {
      throw new global.errs.Existing("邮箱已被注册，请重新输入邮箱");
    }

    // 创建用户
    const user = await UserDao.create({ email, password, username });

    // 绑定默认角色
    const defaultRole = await UserDao.findDefaultRole();
    await UserDao.bindRoles(user.id, [defaultRole.id]);

    // 返回同登录结构
    return await this._issueToken(user.id, expiresIn);
  }

  // 用户登录：verify + 签 token + 返回角色权限
  static async login(req, { requireAdmin = false, expiresIn } = {}) {
    const { email, password } = req.v.get("body");
    const user = await UserDao.verify(email, password);

    if (requireAdmin) {
      const { permissions } = await UserDao.findRolesAndPermissions(user.id);
      if (!permissions.length) {
        throw new global.errs.Forbidden("该账号没有管理端访问权限");
      }
    }

    return await this._issueToken(user.id, expiresIn);
  }

  // 图形验证码（管理端登录使用）
  static async captcha() {
    return createCaptcha();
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

  // 忘记密码：生成 6 位验证码
  static async forgotPassword(req) {
    const { email } = req.v.get("body");

    // 不暴露邮箱是否存在，统一返回同一句话
    const user = await User.findOne({ where: { email } });
    const code = String(Math.floor(100000 + Math.random() * 900000));

    if (user) {
      resetCodes.set(email, {
        code,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      // 没接邮件服务前，验证码打印到后端控制台；
      // 开发环境额外通过 devCode 返回给前端，方便本地调试。
      console.log(`[reset-password] ${email} 的验证码：${code}（10 分钟内有效）`);
    }

    return {
      msg: "如果该邮箱已注册，验证码已生成，请查看后端控制台",
      devCode: process.env.NODE_ENV === "dev" && user ? code : undefined,
    };
  }

  // 重置密码：校验验证码 + 更新密码
  static async resetPassword(req) {
    const { email, code, newPassword } = req.v.get("body");
    const record = resetCodes.get(email);

    if (!record) {
      throw new global.errs.ParametersException("请先获取验证码");
    }
    if (Date.now() > record.expiresAt) {
      resetCodes.delete(email);
      throw new global.errs.ParametersException("验证码已过期，请重新获取");
    }
    if (record.code !== code) {
      throw new global.errs.ParametersException("验证码不正确");
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new global.errs.NotFound("邮箱未注册");
    }

    await UserDao.updatePassword(user.id, newPassword);
    resetCodes.delete(email);

    return { msg: "密码重置成功，请使用新密码登录" };
  }

  // 修改自己的资料（昵称/邮箱）
  static async updateProfile(req) {
    const body = req.v.get("body");
    const current = await UserDao.detail(req.auth.uid);
    const data = {};

    if (body.username !== undefined) data.username = body.username;
    if (body.email !== undefined && body.email !== current.email) {
      if (await UserDao.isExist([body.email], "email")) {
        throw new global.errs.Existing("邮箱已被占用");
      }
      data.email = body.email;
    }

    if (Object.keys(data).length) {
      await UserDao.update(req.auth.uid, data);
    }
    return await UserService.userInfo(req);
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

  // 超级管理员账号只能通过个人资料修改，不能被用户管理接口改/删
  static async _ensureNotSuperAdminTarget(id) {
    const { roles } = await UserDao.findRolesAndPermissions(id);
    if (roles.some((role) => role.code === RoleCode.SUPER_ADMIN)) {
      throw new global.errs.Forbidden("超级管理员账号不可通过用户管理修改或删除");
    }
  }

  // 更新用户
  static async update(req) {
    const id = req.v.get("path.id");
    await UserService._ensureNotSuperAdminTarget(id);

    const data = {};
    const body = req.v.get("body");
    if (body.username !== undefined) data.username = body.username;
    if (body.email !== undefined) data.email = body.email;
    if (body.status !== undefined) data.status = body.status;

    await UserDao.update(id, data);
    return await UserService.detail(req);
  }

  // 删除用户
  static async destroy(req) {
    const id = req.v.get("path.id");
    await UserService._ensureNotSuperAdminTarget(id);
    await UserDao.destroy(id);
    return { id };
  }

  // 分配角色
  static async assignRoles(req) {
    const id = req.v.get("path.id");
    const rawRoleIds = Array.isArray(req.v.get("body.roleIds"))
      ? req.v.get("body.roleIds").map(Number)
      : [];

    const user = await UserDao.findById(id);
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }

    const superRole = await Role.findOne({ where: { code: RoleCode.SUPER_ADMIN } });
    const current = await UserDao.findRolesAndPermissions(id);
    const targetHasSuper = current.roles.some((r) => r.code === RoleCode.SUPER_ADMIN);
    const inputHasSuper = superRole && rawRoleIds.includes(Number(superRole.id));

    // 超级管理员角色只能由系统初始数据拥有，不能再分配给任何人
    if (inputHasSuper && !targetHasSuper) {
      throw new global.errs.Forbidden("超级管理员角色不可分配");
    }

    // 目标用户原本是超级管理员时，强制保留该角色，避免管理员把自己降级/锁死
    const roleIds = rawRoleIds.filter(
      (roleId) => !superRole || Number(roleId) !== Number(superRole.id)
    );
    if (targetHasSuper && superRole) {
      roleIds.unshift(Number(superRole.id));
    }

    // 去重
    const uniqueRoleIds = [...new Set(roleIds)];
    if (!uniqueRoleIds.length) {
      throw new global.errs.Forbidden("用户至少需要保留一个角色");
    }

    // 校验角色存在且不是分类节点
    const roles = await Role.findAll({ where: { id: uniqueRoleIds } });
    if (roles.length !== uniqueRoleIds.length) {
      throw new global.errs.NotFound("存在无效角色");
    }
    if (roles.some((role) => role.isCategory)) {
      throw new global.errs.Forbidden("分类角色不能分配给用户");
    }

    await UserDao.unbindRoles(id);
    await UserDao.bindRoles(id, uniqueRoleIds);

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

  // 登录/注册成功只签发 token，token 仅用于路由写 HttpOnly Cookie
  static async _issueToken(uid, expiresIn) {
    return { token: generateToken(uid, undefined, expiresIn) };
  }
}

module.exports = {
  UserDao,
  UserService,
};