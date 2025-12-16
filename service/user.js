/**
 * @description 用户的数据访问对象
 * @description Data Access Objects for Administrators
 * @author huangchang
 */
const { Op } = require("sequelize");
const { User } = require("@models/user");
const bcrypt = require("bcryptjs");

class UserDao {
  /** 账户是否存在 */
  async isExist(fileds, type) {
    const res = await User.count({
      where: {
        [type]: { [Op.in]: fileds },
      },
    });
    return res === fileds.length;
  }

  // 创建用户
  static async create({ email, password, username }) {
    return await User.create({ username, email, password });
  }

  // 验证账户
  static async verify(email, plainPassword) {
    // 查询用户是否存在
    const user = await User.findOne({
      where: {
        email,
      },
    });
    //验证账户是否存在
    if (!user) {
      throw new global.errs.Existing("账号不存在，请重新输入");
    }
    // 验证密码是否正确
    const correct = bcrypt.compareSync(plainPassword, user.password);

    if (!correct) {
      throw new global.errs.Existing("密码不正确，请重新输入");
    }
    return user;
  }

  // 查询用户信息
  static async detail(id) {
    // 查询管理员是否存在
    const user = await User.findOne({
      where: {
        id,
      },
      attributes: {
        exclude: ["password"],
      },
    });
    if (!user) {
      throw new global.errs.Existing("账号不存在或者已被禁用，请联系管理员！");
    }
    return user;
  }

  // 删除用户
  static async destroy(id) {
    // 检测是否存在用户
    const user = await User.findByPk(id);
    // 不存在抛出错误
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }

    try {
      // 软删除用户
      const res = await user.destroy();
      return [null, res];
    } catch (err) {
      return [err, null];
    }
  }

  // 更新用户
  static async update(id, v) {
    // 查询用户
    const user = await User.findByPk(id);
    if (!user) {
      throw new global.errs.NotFound("没有找到相关用户");
    }

    // 更新用户
    user.email = v.get("body.email");
    user.username = v.get("body.username");
    user.status = v.get("body.status");

    try {
      const res = await user.save();
      return [null, res];
    } catch (err) {
      return [err, null];
    }
  }

  static async list(query = {}) {
    const { id, email, status, username, page = 1, page_size = 10 } = query;
    const filter = {};
    if (email) {
      filter.email = email;
    }
    if (id) {
      filter.id = id;
    }
    if (status) {
      filter.status = status;
    }
    if (username) {
      if (username) {
        filter.username = {
          [Op.like]: `%${username}%`,
        };
      }
    }
    try {
      const user = await User.findAndCountAll({
        where: filter,
        limit: 10,
        offset: (page - 1) * page_size,
        order: [["created_at", "DESC"]],
      });

      const data = {
        data: user.rows,
        // 分页
        meta: {
          current_page: parseInt(page),
          per_page: 10,
          count: user.count,
          total: user.count,
          total_pages: Math.ceil(user.count / 10),
        },
      };
      return [null, data];
    } catch (err) {
      console.log("err", err);
      return [err, null];
    }
  }
}

module.exports = {
  UserDao,
};
