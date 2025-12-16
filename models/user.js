const bcrypt = require("bcryptjs");
const { sqManager } = require("@core/mysql");
const { DataTypes, Model } = require("sequelize");

// 定义用户模型
class User extends Model {
  // 实例方法 - 获取用户发出的评论
  getSentComments(options = {}) {
    return this.getComments({
      ...options,
      include: [
        {
          model: sequelize.models.Article,
          attributes: ["id", "title", "slug"],
          include: [
            {
              model: User,
              as: "author",
              attributes: ["id", "username", "avatar"],
            },
          ],
        },
      ],
    });
  }
  //实例方法 - 获取用户收到的评论
  getReceivedComments(options = {}) {
    return sequelize.models.Comment.findAll({
      ...options,
      include: [
        {
          model: sequelize.models.Article,
          attributes: ["id", "title", "slug"],
          where: { userId: this.id },
          required: true,
        },
        {
          model: User,
          as: "commenter",
          attributes: ["id", "username", "avatar"],
        },
      ],
    });
  }
  // 实例方法 - 获取用户收到的回复
  getReceivedReplies(options = {}) {
    return sequelize.models.Comment.findAll({
      ...options,
      include: [
        {
          model: sequelize.models.Comment,
          as: "parent",
          required: true,
          include: [
            {
              model: User,
              where: { id: this.id },
              required: true,
            },
          ],
        },
        {
          model: User,
          as: "commenter",
          attributes: ["id", "username", "avatar"],
        },
      ],
    });
  }
}

// 初始用户模型
User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "用户唯一标识",
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "用户昵称",
    },
    email: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "登录邮箱",
      validate: {
        isEmail: true, // 邮箱格式验证
      },
    },
    password: {
      type: DataTypes.STRING,
      set(val) {
        // 加密
        const salt = bcrypt.genSaltSync(10);
        // 生成加密密码
        const psw = bcrypt.hashSync(val, salt);
        this.setDataValue("password", psw);
      },
      allowNull: false,
      comment: "登录密码",
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: true,
      defaultValue: 1,
      comment: "用户状态：0-禁用,1-正常",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "User",
    tableName: "users",
  }
);

sqManager.initTable(User);

module.exports = {
  User,
};
