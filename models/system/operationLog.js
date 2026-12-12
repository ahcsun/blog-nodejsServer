const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

class OperationLog extends Model {}

OperationLog.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, comment: "操作用户ID" },
    username: { type: DataTypes.STRING(50), allowNull: true, comment: "操作用户名快照" },
    method: { type: DataTypes.STRING(10), allowNull: false, comment: "HTTP方法" },
    path: { type: DataTypes.STRING(255), allowNull: false, comment: "请求路径" },
    status: { type: DataTypes.INTEGER, allowNull: false, comment: "HTTP状态码" },
    duration_ms: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, comment: "耗时毫秒" },
    ip: { type: DataTypes.STRING(64), allowNull: true, comment: "客户端IP" },
    user_agent: { type: DataTypes.STRING(255), allowNull: true, comment: "User-Agent" },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "OperationLog",
    tableName: "operation_logs",
    indexes: [
      { fields: ["created_at"] },
      { fields: ["user_id"] },
      { fields: ["path"] },
    ],
  }
);

sqManager.initTable(OperationLog);

module.exports = { OperationLog };
