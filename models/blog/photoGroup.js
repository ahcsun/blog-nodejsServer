const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 照片组模型：一次批量上传对应一个组
class PhotoGroup extends Model {}

PhotoGroup.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "照片组id",
    },
    album_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "所属相册id",
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "组标题",
    },
    upload_time: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "上传时间（组级，代表这一批什么时候上传）",
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "上传用户id",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "PhotoGroup",
    tableName: "blog_photo_groups",
    indexes: [
      { fields: ["album_id"] },
      { fields: ["upload_time"] },
    ],
  }
);

sqManager.initTable(PhotoGroup);

module.exports = { PhotoGroup };