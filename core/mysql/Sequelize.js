const fs = require("fs");
const Sequelize = require("sequelize");
const path = require("path");
const { chalkINFO, chalkSUCCESS, chalkERROR } = require("@lib/chalkTip.js");

class SequelizeManager {
  constructor(dbName, user, password, config) {
    // 数据库配置
    this.dbName = dbName;
    this.user = user;
    this.password = password;
    this.config = config;
    //主要用于检查是否存在第一次选择使用数据库
    this.isExitFirstUseDb = false;
    // squelize实例
    this.sequelize = new Sequelize(dbName, user, password, config);
  }
  /**
   * 初始化数据库：
   * force:重置所有
   * alert:校正现有数据库
   * create:只创建缺失的表（不改已有表）
   * load:加载数据库表
   */
  async initDb(type) {
    switch (type) {
      case "drop":
        chalkINFO("开始重置数据库所有表");
        await this.dropAllTables();
        this.loadAllModel();
        //创建不存在的表
        await this.sequelize.sync();
        chalkINFO("重置数据库所有表已完成！");
        break;
      case "force":
        chalkINFO("开始初始化数据库所有表");
        await this.deleteForeignKeys();
        await this.deleteIndexs();
        this.loadAllModel();
        //将创建表,如果表已经存在,则将其首先删除
        await this.sequelize.sync({ force: true });
        chalkSUCCESS("初始化数据库所有表完成！");
        break;
      case "create":
        chalkINFO("开始创建缺失的数据表");
        this.loadAllModel();
        // sync() 不带 force/alter：只 CREATE TABLE IF NOT EXISTS，已有表不动
        await this.sequelize.sync();
        chalkSUCCESS("缺失数据表创建完成");
        break;
      case "alert":
        chalkINFO("开始校正数据库所有表");
        this.loadAllModel();
        // 这将检查数据库中表的当前状态(它具有哪些列,它们的数据类型等),然后在表中进行必要的更改以使其与模型匹配.
        await this.sequelize.sync({ alter: true });
        chalkSUCCESS("校正数据库所有表完成！");
        break;
      case "load":
        // 表依赖关系初始化
        require("@models/relation");
        break;
      default:
        chalkERROR("initDb参数不正确！");
    }
  }
  /**
   * 初始化表
   * @param model
   * @param type
   */
  async initTable(model, type) {
    try {
      switch (type) {
        case "drop":
          chalkINFO(`开始删除${model.tableName}表`);
          await model.drop();
          chalkSUCCESS(`${model.tableName}表刚刚删除！`);
          break;
        case "force":
          chalkINFO(`开始(重新)创建${model.tableName}表`);
          await this.deleteForeignKeys(model);
          await this.deleteIndexs(model);
          // 将创建表,如果表已经存在,则将其首先删除
          await model.sync({ force: true });
          chalkSUCCESS(`${model.tableName}表刚刚(重新)创建！`);
          break;
        case "alert":
          chalkINFO(`开始同步${model.tableName}表`);
          // 这将检查数据库中表的当前状态(它具有哪些列,它们的数据类型等),然后在表中进行必要的更改以使其与模型匹配.
          await this.sequelize.sync({ alter: true });
          chalkSUCCESS(`${model.tableName}表刚刚同步成功！`);
          break;
        default:
          Promise.resolve(`加载数据库表: ${model.tableName}`).then((msg) => chalkINFO(msg));
      }
    } catch (error) {
      chalkERROR(`initTable失败${error.message}`);
      throw new Error(error);
    }
  }

  /**
   * 重新连接数据库
   */
  async reconnect(dbName = this.dbName) {
    // 重新连接后不存在第一次use数据库
    this.isExitFirstUseDb = false;
    try {
      // 关闭旧连接
      await this.sequelize.close();
      // 创建新连接
      this.sequelize = new Sequelize(
        dbName,
        this.user,
        this.password,
        this.config
      );
    } catch (error) {
      chalkERROR(`重连失败`);
    }
  }
  /**
   * 得到更新后的sequelize实例
   */
  getConnection() {
    return this.sequelize;
  }
  /**
   * 递归读取目录中的所有文件（使用 Async/Await）
   * @param {string} dirPath - 要读取的目录路径
   * @returns {Promise<array>} - 包含所有文件路径的数组
   */
  readDirRecursive(dirPath, options = {}) {
    const { filter = () => true, includeDirs = false } = options;
    const files = fs.readdirSync(dirPath);
    const result = [];

    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      // 如果是目录，递归读取
      if (stat.isDirectory()) {
        // 读取所有文件和目录
        if (includeDirs && filter(filePath, stat)) {
          result.push(filePath);
        }
        const subFiles = this.readDirRecursive(filePath, options);
        result.push(...subFiles);
      } else if (filter(filePath, stat)) {
        // 如果是文件且通过过滤器，添加到结果数组
        result.push(filePath);
      }
    }
    return result;
  }
  /**
   * 加载所有model
   */
  loadAllModel = () => {
    this.readDirRecursive(`${process.cwd()}/models`).forEach((filePath) => { require(filePath).default;});
  };
  /**
   *  删除外键
   */
  async deleteForeignKeys(model) {
    try {
      const queryInterface = await this.sequelize.getQueryInterface();
      let allTables = [];
      if (model) {
        allTables = [model.name];
      } else {
        // 获取所有表名
        allTables = await queryInterface.showAllTables();
      }
      chalkINFO(`需要删除外键的表:${allTables.toString()}`);
      // 获取所有表的外键信息
      const foreignKeysPromises = allTables.map((table) =>
        queryInterface.getForeignKeysForTables([table])
      );
      const foreignKeysResults = await Promise.all(foreignKeysPromises);
      // 收集所有外键删除操作（按顺序执行，避免依赖问题）
      const removeOperations = [];
      foreignKeysResults.forEach((result) => {
        const tableName = Object.keys(result)[0];
        const constraints = result[tableName];
        if (constraints && constraints.length > 0) {
          chalkINFO(`${tableName} 表的外键: ${constraints.toString()}`);
          // 为每个外键创建删除操作
          constraints.forEach((cs) => {
            removeOperations.push(async () => {
              try {
                // 对于MySQL，可能需要先禁用外键检查
                // await queryInterface.sequelize.query( "SET FOREIGN_KEY_CHECKS = 0");
                await queryInterface.removeConstraint(tableName,cs);
                chalkSUCCESS(`成功删除外键: ${tableName}.${cs}`);
                // await queryInterface.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
              } catch (error) {
                chalkERROR( `删除外键失败: ${tableName}.${cs}`,error);
              }
            });
          });
        } else {
          chalkINFO(`${tableName} 表没有外键约束`);
        }
      });
      chalkINFO(`开始删除 ${removeOperations.length} 个外键约束`);
      // 顺序执行删除操作，避免并行操作导致的依赖问题
      for (const operation of removeOperations) {
        await operation();
      }
      chalkSUCCESS(`删除所有${allTables.toString()}表的外键成功！`);
    } catch (error) {
      chalkERROR("删除外键过程中发生错误", error.message);
      throw error; 
    }
  }
  /**
   * 删除索引（除了PRIMARY）
   */
  async deleteIndexs(model) {
    try {
      const queryInterface = this.sequelize.getQueryInterface();
      let allTables = [];
      // 确定要处理的表
      if (model) {
        allTables = [model.name];
      } else {
        allTables = await queryInterface.showAllTables();
      }
      chalkINFO(`需要删除索引的表: ${allTables.toString()}`);
      // 获取所有表的索引信息
      const indexPromises = allTables.map((table) => queryInterface.showIndex(table));
      const indexResults = await Promise.all(indexPromises);
      // 收集所有需要删除的索引操作
      const removeIndexOperations = [], indexSummary = {};
      indexResults.forEach((tableIndexes, i) => {
        const tableName = allTables[i];
        indexSummary[tableName] = [];
        tableIndexes.forEach((indexInfo) => {
          const indexName = indexInfo.name;
          indexSummary[tableName].push(indexName);
          // 不删除主键索引
          if (indexName !== "PRIMARY") {
            removeIndexOperations.push(async () => {
              try {
                await queryInterface.removeIndex(tableName, indexName);
                chalkSUCCESS(`成功删除索引: ${tableName}.${indexName}`);
              } catch (error) {
                chalkERROR(`删除索引失败: ${tableName}.${indexName}`, error);
              }
            });
          }
        });
        chalkINFO(`${tableName}表的索引: ${indexSummary[tableName].toString()}`);
      });
      // 执行所有删除操作
      chalkINFO(`开始删除 ${removeIndexOperations.length} 个索引`);
      // 顺序执行删除操作，避免并行操作导致的依赖问题
      for (const operation of removeIndexOperations) {
        await operation();
      }
      chalkSUCCESS(`删除所有${allTables.toString()}表的索引成功！`);
    } catch (error) {
      chalkERROR(`删除索引失败！`, error.message);
      throw error; 
    }
  }
  /**
   * 删除当前数据库下的所有表
   */
  async dropAllTables() {
    try {
      // 1. 禁用外键检查，避免因外键约束导致删除失败
      await this.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");

      // 2. 获取当前数据库中的所有表名
      const [results] = await this.sequelize.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = '${this.sequelize.config.database}';
      `);

      // 3. 生成并执行删除所有表的 SQL 语句
      const tableNames = results.map((result) => result.TABLE_NAME);
      for (const tableName of tableNames) {
        // 使用反引号包裹表名，避免表名是关键字时出错
        await this.sequelize.query(`DROP TABLE \`${tableName}\``);
        chalkINFO(`已删除的表: ${tableName}`);
      }

      // 4. 重新启用外键检查
      await this.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
      chalkSUCCESS("所有表删除成功.");
    } catch (error) {
      chalkERROR("所有表删除失败:", error);
    }
  }
}

module.exports = SequelizeManager;
